/**
 * Отдельный Google Apps Script для приёма анонимных ответов опроса
 * Центра практик «Мастерская» (Ростов-на-Дону).
 *
 * Гарантии безопасности и изоляции:
 * - Развёртывается как отдельный standalone-проект на script.google.com:
 *   не изменяет существующие скрипты CRM, Telegram-бота и другие листы таблицы.
 * - Работает исключительно с листом «Исследование спроса» в таблице CRM:
 *   ID таблицы: 1cjygLqqAtKQ3E0MEZc-JW0NB8U814qu-OB1z6bDLNJg
 * - Сама Google Таблица остаётся приватной (публичный доступ не открывается).
 * - Перед каждой записью проверяет точное соответствие заголовков листа.
 * - Сохраняет «Дата и время» как нативное значение Date для аналитики Google Sheets.
 * - Не блокирует одинаковые по содержанию ответы разных посетителей.
 * - Защищает от повторных отправок строго по уникальному responseId (идемпотентно:
 *   при повторе того же responseId возвращает { ok: true, saved: true, duplicate: true }
 *   без создания второй строки).
 * - Анонимный сбор: не собирает ФИО, телефон, email, Telegram или IP.
 */

const DEFAULT_SPREADSHEET_ID = '1cjygLqqAtKQ3E0MEZc-JW0NB8U814qu-OB1z6bDLNJg';
const TARGET_SHEET_NAME = 'Исследование спроса';
const TIMEZONE = 'Europe/Moscow';
const DATE_DISPLAY_FORMAT = 'dd.mm.yyyy hh:mm:ss';

const EXPECTED_HEADERS = [
  'ID ответа',
  'Дата и время',
  'Интересующие направления',
  'Потребности',
  'Условия посещения',
  'Свободный комментарий',
  'Источник перехода',
  'Версия опроса',
];

const LIMITS = {
  maxPayloadBytes: 8192,
  minElapsedMs: 2500,
  maxListItems: 20,
  maxFieldLength: 800,
  maxCommentLength: 1000,
  maxSourceLength: 250,
  maxVersionLength: 32,
  rateLimitWindowSec: 60,
  maxRequestsPerWindow: 25,
};

function getSpreadsheetId_() {
  const propId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  return (propId || DEFAULT_SPREADSHEET_ID).trim();
}

/**
 * Возвращает ТОЛЬКО целевой лист «Исследование спроса» и проверяет заголовки.
 * Другие листы таблицы не читаются и не изменяются.
 */
function getValidatedTargetSheet_() {
  const spreadsheet = SpreadsheetApp.openById(getSpreadsheetId_());
  let sheet = spreadsheet.getSheetByName(TARGET_SHEET_NAME);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(TARGET_SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(EXPECTED_HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, EXPECTED_HEADERS.length).setFontWeight('bold');
    return { ok: true, sheet: sheet };
  }

  const headerRow = sheet.getRange(1, 1, 1, EXPECTED_HEADERS.length).getValues()[0];
  for (let i = 0; i < EXPECTED_HEADERS.length; i++) {
    const actual = String(headerRow[i] || '').trim();
    if (actual !== EXPECTED_HEADERS[i]) {
      return {
        ok: false,
        error:
          'Заголовки листа «' +
          TARGET_SHEET_NAME +
          '» не соответствуют ожидаемой структуре (колонка ' +
          (i + 1) +
          ': ожидалось «' +
          EXPECTED_HEADERS[i] +
          '», найдено «' +
          actual +
          '»).',
      };
    }
  }

  return { ok: true, sheet: sheet };
}

/**
 * Нейтрализация формул Google Sheets (защита от CSV/Formula Injection)
 * и ограничение длины текста.
 */
function sanitizeCellText_(value, maxLength) {
  let str = typeof value === 'string' ? value.replace(/\r\n/g, '\n').trim() : '';
  if (str.length > maxLength) {
    str = str.slice(0, maxLength);
  }
  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }
  return str;
}

function normalizeListField_(items, customText, maxLength) {
  const parts = [];
  if (Array.isArray(items)) {
    const sliced = items.slice(0, LIMITS.maxListItems);
    for (let i = 0; i < sliced.length; i++) {
      const cleaned = sanitizeCellText_(String(sliced[i] || ''), 160);
      if (cleaned) parts.push(cleaned);
    }
  }
  const custom = sanitizeCellText_(customText || '', 300);
  if (custom) {
    parts.push('Свой вариант: ' + custom);
  }
  return sanitizeCellText_(parts.join('; '), maxLength);
}

/**
 * Ищет существующую строку с таким же responseId в колонке A («ID ответа»).
 * Возвращает номер строки (>= 2) или 0, если запись ещё не существует.
 */
function findExistingRowByResponseId_(sheet, responseId) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return 0;
  const match = sheet.getRange(2, 1, lastRow - 1, 1).createTextFinder(responseId).matchEntireCell(true).matchCase(true).findNext();
  return match ? match.getRow() : 0;
}

function checkGlobalRateLimit_(cache) {
  const bucket = Math.floor(Date.now() / (LIMITS.rateLimitWindowSec * 1000));
  const key = 'rl:' + bucket;
  const current = Number(cache.get(key) || '0');
  if (current >= LIMITS.maxRequestsPerWindow) {
    return false;
  }
  cache.put(key, String(current + 1), LIMITS.rateLimitWindowSec + 10);
  return true;
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

/**
 * Проверка доступности веб-приложения (не раскрывает данные таблицы).
 */
function doGet() {
  return jsonResponse_({
    ok: true,
    service: 'masterskaya-demand-survey',
    sheet: TARGET_SHEET_NAME,
    version: 'v1.0',
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  let locked = false;
  try {
    const raw =
      e && e.postData && typeof e.postData.contents === 'string'
        ? e.postData.contents
        : '';

    if (!raw || Utilities.newBlob(raw).getBytes().length > LIMITS.maxPayloadBytes) {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: 'INVALID_PAYLOAD_SIZE',
        error: 'Некорректный размер запроса.',
      });
    }

    let data;
    try {
      data = JSON.parse(raw);
    } catch (_) {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: 'INVALID_JSON',
        error: 'Не удалось разобрать JSON-запрос.',
      });
    }

    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: 'INVALID_PAYLOAD',
        error: 'Пустой или некорректный объект данных.',
      });
    }

    // 1. Антиспам: honeypot-поле должно оставаться пустым
    if (typeof data.website !== 'string' || data.website.trim().length > 0) {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: 'SPAM_REJECTED',
        error: 'Запрос отклонён защитой от спама.',
      });
    }

    // 2. Антиспам: минимальное время заполнения формы человеком
    const elapsedMs = data.elapsedMs;
    if (!Number.isFinite(elapsedMs) || elapsedMs < LIMITS.minElapsedMs) {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: 'TOO_FAST',
        error: 'Форма отправлена слишком быстро. Попробуйте через пару секунд.',
      });
    }

    // 3. Проверка уникального ID ответа
    const responseId = typeof data.responseId === 'string' ? data.responseId.trim() : '';
    if (!/^mst-[a-zA-Z0-9_-]{4,60}$/.test(responseId)) {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: 'INVALID_RESPONSE_ID',
        error: 'Некорректный идентификатор ответа.',
      });
    }

    const listFields = ['practices', 'needs', 'conditions'];
    const validLists = listFields.every(function (key) {
      const values = data[key];
      return Array.isArray(values) && values.length <= LIMITS.maxListItems &&
        values.every(function (item) { return typeof item === 'string' && item.trim().length > 0 && item.length <= 160; }) &&
        new Set(values).size === values.length;
    });
    const textLimits = { practicesCustom: 300, needsCustom: 300, conditionsCustom: 300,
      comment: LIMITS.maxCommentLength, source: LIMITS.maxSourceLength };
    const validText = Object.keys(textLimits).every(function (key) {
      return typeof data[key] === 'string' && data[key].length <= textLimits[key];
    });
    if (!validLists || !validText || data.surveyVersion !== 'v1.0') {
      return jsonResponse_({ ok: false, saved: false, code: 'INVALID_SCHEMA',
        error: 'Некорректный формат ответа. Обновите страницу и повторите опрос.' });
    }

    // 4. Нормализация и валидация содержательных полей (строго анонимно)
    const practicesCell = normalizeListField_(
      data.practices,
      data.practicesCustom,
      LIMITS.maxFieldLength
    );
    const needsCell = normalizeListField_(
      data.needs,
      data.needsCustom,
      LIMITS.maxFieldLength
    );
    const conditionsCell = normalizeListField_(
      data.conditions,
      data.conditionsCustom,
      LIMITS.maxFieldLength
    );
    const commentCell = sanitizeCellText_(data.comment || '', LIMITS.maxCommentLength);
    const sourceCell = sanitizeCellText_(data.source || 'direct', LIMITS.maxSourceLength);
    const versionCell = sanitizeCellText_(data.surveyVersion || 'v1.0', LIMITS.maxVersionLength);

    if (!practicesCell && !needsCell && !conditionsCell && !commentCell) {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: 'EMPTY_ANSWERS',
        error: 'Опрос не содержит ни одного ответа.',
      });
    }

    // 5. Атомарная проверка заголовков, идемпотентности по responseId и запись строки
    lock.waitLock(10000);
    locked = true;

    const cache = CacheService.getScriptCache();
    const sheetCheck = getValidatedTargetSheet_();
    if (!sheetCheck.ok) {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: 'HEADER_MISMATCH',
        error: 'Хранилище временно недоступно. Повторите попытку позже.',
      });
    }

    const sheet = sheetCheck.sheet;
    const existingRow = findExistingRowByResponseId_(sheet, responseId);
    if (existingRow > 0) {
      const existingDateVal = sheet.getRange(existingRow, 2).getValue();
      const existingRecordedAt =
        existingDateVal instanceof Date
          ? Utilities.formatDate(existingDateVal, TIMEZONE, 'dd.MM.yyyy HH:mm:ss')
          : undefined;

      return jsonResponse_({
        ok: true,
        saved: true,
        duplicate: true,
        responseId: responseId,
        recordedAt: existingRecordedAt,
        rowNumber: existingRow,
        sheet: TARGET_SHEET_NAME,
      });
    }

    if (!checkGlobalRateLimit_(cache)) {
      return jsonResponse_({ ok: false, saved: false, code: 'RATE_LIMITED',
        error: 'Слишком много отправок за минуту. Повторите чуть позже.' });
    }

    // Нативное значение Date для аналитики, фильтров и сводных таблиц Google Sheets
    const now = new Date();
    const recordedAt = Utilities.formatDate(now, TIMEZONE, 'dd.MM.yyyy HH:mm:ss');

    const rowValues = [
      responseId,       // 1. ID ответа
      now,              // 2. Дата и время (нативный тип Date)
      practicesCell,    // 3. Интересующие направления
      needsCell,        // 4. Потребности
      conditionsCell,   // 5. Условия посещения
      commentCell,      // 6. Свободный комментарий
      sourceCell,       // 7. Источник перехода
      versionCell,      // 8. Версия опроса
    ];

    sheet.appendRow(rowValues);
    const rowNumber = sheet.getLastRow();
    sheet.getRange(rowNumber, 2).setNumberFormat(DATE_DISPLAY_FORMAT);
    SpreadsheetApp.flush();


    return jsonResponse_({
      ok: true,
      saved: true,
      duplicate: false,
      responseId: responseId,
      recordedAt: recordedAt,
      rowNumber: rowNumber,
      sheet: TARGET_SHEET_NAME,
    });
  } catch (_) {
    return jsonResponse_({
      ok: false,
      saved: false,
      code: 'SERVER_ERROR',
      error: 'Внутренняя ошибка при записи в лист «' + TARGET_SHEET_NAME + '».',
    });
  } finally {
    try {
      if (locked) lock.releaseLock();
    } catch (_) {
      // ignore if lock was not acquired
    }
  }
}
