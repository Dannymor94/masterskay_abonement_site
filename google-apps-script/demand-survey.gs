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
 * - При создании листа (если его ещё нет) добавляет его в конец книги,
 *   чтобы не сдвигать индексы существующих листов CRM.
 * - Перед каждой записью проверяет точное соответствие всех 8 заголовков листа.
 * - Сохраняет «Дата и время» как нативное значение Date в 24-часовом формате
 *   dd.MM.yyyy HH:mm:ss для аналитики, фильтров и сводных таблиц Google Sheets.
 * - Форматирует текстовые колонки как plain text (@) до записи, чтобы Google Sheets
 *   не искажал ответы вроде «1-2 раза» и не исполнял формулы.
 * - Не блокирует одинаковые по содержанию ответы разных посетителей.
 * - Защищает от повторных отправок строго по уникальному responseId (идемпотентно:
 *   при повторе того же responseId возвращает { ok: true, saved: true, duplicate: true }
 *   без создания второй строки).
 * - Анонимный сбор: не собирает ФИО, телефон, email, Telegram или IP.
 */

const DEFAULT_SPREADSHEET_ID = '1cjygLqqAtKQ3E0MEZc-JW0NB8U814qu-OB1z6bDLNJg';
const TARGET_SHEET_NAME = 'Исследование спроса';
const DEFAULT_TIMEZONE = 'Europe/Moscow';
const DATE_DISPLAY_FORMAT = 'dd.MM.yyyy HH:mm:ss';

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

const ROW_NUMBER_FORMATS = [
  '@',                  // 1. ID ответа (текст)
  DATE_DISPLAY_FORMAT,  // 2. Дата и время (нативная дата/время 24ч)
  '@',                  // 3. Интересующие направления (текст)
  '@',                  // 4. Потребности (текст)
  '@',                  // 5. Условия посещения (текст)
  '@',                  // 6. Свободный комментарий (текст)
  '@',                  // 7. Источник перехода (текст)
  '@',                  // 8. Версия опроса (текст)
];

const LIMITS = {
  maxPayloadChars: 8192,
  minElapsedMs: 2500,
  maxListItems: 20,
  maxItemLength: 160,
  maxCustomLength: 300,
  maxFieldLength: 800,
  maxCommentLength: 1000,
  maxSourceLength: 250,
  maxVersionLength: 32,
  rateLimitWindowSec: 60,
  maxRequestsPerWindow: 25,
  responseIdCacheTtlSec: 6 * 60 * 60, // 6 часов
};

function getSpreadsheetId_() {
  const propId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  return (propId || DEFAULT_SPREADSHEET_ID).trim();
}

/**
 * Безопасная разовая проверка/подготовка листа из редактора Apps Script.
 * Нажмите «Выполнить» для этой функции перед публикацией веб-приложения, чтобы:
 * 1) выдать скрипту доступ к вашей таблице,
 * 2) убедиться, что лист «Исследование спроса» и все 8 заголовков в порядке.
 * Тестовые строки НЕ создаются, другие листы CRM НЕ затрагиваются.
 */
function setupDemandSurveySheet() {
  const result = getValidatedTargetSheet_();
  if (!result.ok) {
    throw new Error(result.error);
  }
  const msg =
    'Готово: лист «' +
    TARGET_SHEET_NAME +
    '» проверен, заголовки соответствуют 8 колонкам (часовой пояс таблицы: ' +
    result.timezone +
    ').';
  Logger.log(msg);
  return msg;
}

/**
 * Возвращает ТОЛЬКО целевой лист «Исследование спроса» и проверяет заголовки.
 * Другие листы таблицы не читаются и не изменяются.
 */
function getValidatedTargetSheet_() {
  const spreadsheet = SpreadsheetApp.openById(getSpreadsheetId_());
  const timezone = spreadsheet.getSpreadsheetTimeZone() || DEFAULT_TIMEZONE;
  let sheet = spreadsheet.getSheetByName(TARGET_SHEET_NAME);

  if (!sheet) {
    // Добавляем новый лист строго в конец, чтобы не смещать индексы листов CRM
    sheet = spreadsheet.insertSheet(TARGET_SHEET_NAME, spreadsheet.getNumSheets());
  }

  if (sheet.getLastRow() === 0) {
    if (sheet.getMaxColumns() < EXPECTED_HEADERS.length) {
      sheet.insertColumnsAfter(
        sheet.getMaxColumns(),
        EXPECTED_HEADERS.length - sheet.getMaxColumns()
      );
    }
    const headerRange = sheet.getRange(1, 1, 1, EXPECTED_HEADERS.length);
    headerRange.setNumberFormat('@');
    headerRange.setValues([EXPECTED_HEADERS]);
    headerRange.setFontWeight('bold');
    sheet.setFrozenRows(1);
    SpreadsheetApp.flush();
    return { ok: true, sheet: sheet, timezone: timezone };
  }

  if (sheet.getMaxColumns() < EXPECTED_HEADERS.length) {
    return {
      ok: false,
      error:
        'В листе «' +
        TARGET_SHEET_NAME +
        '» недостаточно колонок (ожидается ' +
        EXPECTED_HEADERS.length +
        ', найдено ' +
        sheet.getMaxColumns() +
        ').',
    };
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

  return { ok: true, sheet: sheet, timezone: timezone };
}

/**
 * Очищает текстовый фрагмент: убирает управляющие символы, обрезает пробелы и длину.
 */
function cleanSegmentText_(value, maxLength) {
  if (typeof value !== 'string') return '';
  let str = value
    .replace(/\r\n/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
  if (str.length > maxLength) {
    str = str.slice(0, maxLength);
  }
  return str;
}

/**
 * Нейтрализация формул Google Sheets (защита от Formula/CSV Injection)
 * и ограничение длины текста итоговой ячейки.
 */
function sanitizeCellText_(value, maxLength) {
  let str = cleanSegmentText_(value, maxLength);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }
  return str;
}

function normalizeListField_(items, customText, maxLength) {
  const parts = [];
  const seen = {};

  if (Array.isArray(items)) {
    const sliced = items.slice(0, LIMITS.maxListItems);
    for (let i = 0; i < sliced.length; i++) {
      const cleaned = cleanSegmentText_(sliced[i], LIMITS.maxItemLength);
      if (cleaned && !seen[cleaned]) {
        seen[cleaned] = true;
        parts.push(cleaned);
      }
    }
  }

  const custom = cleanSegmentText_(customText, LIMITS.maxCustomLength);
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

  const values = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = values.length - 1; i >= 0; i--) {
    if (String(values[i][0] || '').trim() === responseId) {
      return i + 2;
    }
  }
  return 0;
}

function readCachedDuplicate_(cache, key) {
  const raw = cache.get(key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return {
        rowNumber: Number(parsed.rowNumber) || undefined,
        recordedAt: typeof parsed.recordedAt === 'string' ? parsed.recordedAt : undefined,
      };
    }
  } catch (_) {
    const numericRow = Number(raw);
    if (Number.isFinite(numericRow) && numericRow >= 2) {
      return { rowNumber: numericRow, recordedAt: undefined };
    }
  }
  return null;
}

function writeCachedDuplicate_(cache, key, rowNumber, recordedAt) {
  cache.put(
    key,
    JSON.stringify({ rowNumber: rowNumber, recordedAt: recordedAt }),
    LIMITS.responseIdCacheTtlSec
  );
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
  let lockAcquired = false;

  try {
    const raw =
      e && e.postData && typeof e.postData.contents === 'string'
        ? e.postData.contents
        : '';

    if (!raw || raw.length > LIMITS.maxPayloadChars) {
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
    if (
      data.website !== undefined &&
      data.website !== null &&
      String(data.website).trim().length > 0
    ) {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: 'SPAM_REJECTED',
        error: 'Запрос отклонён защитой от спама.',
      });
    }

    // 2. Антиспам: минимальное время заполнения формы человеком
    const elapsedMs = Number(data.elapsedMs);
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
    if (!/^[a-zA-Z0-9_-]{8,64}$/.test(responseId)) {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: 'INVALID_RESPONSE_ID',
        error: 'Некорректный идентификатор ответа.',
      });
    }

    // 4. Нормализация и валидация содержательных полей (строго анонимно)
    const practicesCell = normalizeListField_(
      data.practices,
      data.practicesCustom,
      LIMITS.maxFieldLength
    );
    const needsCell = normalizeListField_(
      data.needs !== undefined ? data.needs : data.goals,
      data.needsCustom !== undefined ? data.needsCustom : data.goalsCustom,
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
    lockAcquired = lock.tryLock(10000);
    if (!lockAcquired) {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: 'LOCK_TIMEOUT',
        error: 'Таблица сейчас занята другой записью. Повторите отправку через пару секунд.',
      });
    }

    const cache = CacheService.getScriptCache();
    const idCacheKey = 'id:' + responseId;
    const cachedDuplicate = readCachedDuplicate_(cache, idCacheKey);

    if (cachedDuplicate) {
      return jsonResponse_({
        ok: true,
        saved: true,
        duplicate: true,
        responseId: responseId,
        recordedAt: cachedDuplicate.recordedAt,
        rowNumber: cachedDuplicate.rowNumber,
        sheet: TARGET_SHEET_NAME,
      });
    }

    if (!checkGlobalRateLimit_(cache)) {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: 'RATE_LIMITED',
        error: 'Слишком много отправок за минуту. Повторите чуть позже.',
      });
    }

    const sheetCheck = getValidatedTargetSheet_();
    if (!sheetCheck.ok) {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: 'HEADER_MISMATCH',
        error: sheetCheck.error,
      });
    }

    const sheet = sheetCheck.sheet;
    const timezone = sheetCheck.timezone;

    const existingRow = findExistingRowByResponseId_(sheet, responseId);
    if (existingRow > 0) {
      const existingDateVal = sheet.getRange(existingRow, 2).getValue();
      const existingRecordedAt =
        existingDateVal instanceof Date
          ? Utilities.formatDate(existingDateVal, timezone, DATE_DISPLAY_FORMAT)
          : undefined;

      writeCachedDuplicate_(cache, idCacheKey, existingRow, existingRecordedAt);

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

    // Нативное значение Date для аналитики, фильтров и сводных таблиц Google Sheets
    const now = new Date();
    const recordedAt = Utilities.formatDate(now, timezone, DATE_DISPLAY_FORMAT);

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

    const targetRow = sheet.getLastRow() + 1;
    if (targetRow > sheet.getMaxRows()) {
      sheet.insertRowsAfter(sheet.getMaxRows(), 100);
    }

    // Сначала задаём форматы (plain text для текста + 24ч дата/время для колонки 2), затем пишем значения
    const targetRange = sheet.getRange(targetRow, 1, 1, EXPECTED_HEADERS.length);
    targetRange.setNumberFormats([ROW_NUMBER_FORMATS]);
    targetRange.setValues([rowValues]);
    SpreadsheetApp.flush();

    writeCachedDuplicate_(cache, idCacheKey, targetRow, recordedAt);

    return jsonResponse_({
      ok: true,
      saved: true,
      duplicate: false,
      responseId: responseId,
      recordedAt: recordedAt,
      rowNumber: targetRow,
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
    if (lockAcquired) {
      try {
        lock.releaseLock();
      } catch (_) {
        // ignore release error
      }
    }
  }
}
