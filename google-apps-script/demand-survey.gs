/**
 * Отдельный Google Apps Script для приёма анонимных ответов опроса
 * Центра практик «Мастерская» (Ростов-на-Дону).
 *
 * Гарантии безопасности, валидации и изоляции:
 * - Развёртывается как отдельный standalone-проект на script.google.com:
 *   не изменяет существующие скрипты CRM, Telegram-бота и другие листы таблицы.
 * - Работает исключительно с листом «Исследование спроса» в таблице CRM:
 *   ID таблицы задаётся в Script Properties (SPREADSHEET_ID) с резервным ID таблицы CRM.
 * - Сама Google Таблица остаётся приватной (публичный доступ не открывается).
 * - При создании листа (если его ещё нет) добавляет его строго в конец книги,
 *   чтобы не сдвигать индексы существующих листов CRM.
 * - Перед каждой записью проверяет точное соответствие всех 8 заголовков листа.
 * - Строго валидирует версию опроса (surveyVersion) и допустимые варианты ответов
 *   по схеме версии; неизвестные значения отклоняются (свободный текст — только в custom/comment).
 * - Идемпотентность по responseId подтверждается ТОЛЬКО по фактическому наличию строки
 *   в Google Таблице (кеш используется лишь как ускоряющая подсказка номера строки и
 *   всегда перепроверяется по ячейке листа; если строку удалили — ответ запишется заново).
 * - Повтор уже сохранённого responseId проверяется ДО квоты новых записей, поэтому
 *   исчерпанный лимит новых отправок не блокирует честный retry.
 * - Одинаковые по содержанию ответы разных посетителей (с разными responseId) сохраняются отдельно.
 * - Сохраняет «Дата и время» как нативное значение Date (dd.MM.yyyy HH:mm:ss),
 *   а текстовые колонки форматирует как plain text (@) до записи + защищает от формул.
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

const UNSURE_OPTION_LABEL = 'Пока не знаю';

/**
 * Строгие схемы допустимых вариантов по версиям опроса.
 * Поддерживаются как ID вариантов, так и канонические русские подписи (нормализуются в подписи).
 */
const SURVEY_SCHEMAS = {
  'v1.0': {
    practices: {
      'hatha-beginner': 'Хатха-йога для начинающих',
      'hatha-meditation': 'Хатха-йога + медитация',
      'yoga-nidra': 'Йога-нидра и глубокое расслабление',
      'kundalini': 'Кундалини-йога и дыхание',
      'meditation': 'Медитация и практики внимания',
      'back-mobility': 'Мягкая йога для спины и суставов',
      'singing-bowls': 'Практики под поющие чаши / антистресс',
      'individual': 'Индивидуальные занятия и консультации',
      'unsure': UNSURE_OPTION_LABEL,
    },
    needs: {
      'stress-sleep': 'Снять стресс, тревожность и выровнять сон',
      'back-strength': 'Укрепить спину, гибкость и силу тела',
      'breath-calm': 'Освоить дыхание и научиться замедляться',
      'gentle-start': 'Мягко войти в йогу с нуля без травм',
      'energy-balance': 'Восстановить энергию и внутреннюю опору',
      'regular-rhythm': 'Выстроить устойчивый регулярный ритм',
      'deep-practice': 'Углубить личную практику и медитацию',
      'unsure': UNSURE_OPTION_LABEL,
    },
    conditions: {
      'early-morning': 'Раннее утро (07:00–09:00)',
      'daytime': 'Дневные слоты (10:00–16:00)',
      'evening': 'Вечер после работы (18:30–22:00)',
      'weekend': 'Выходные дни (Сб–Вс)',
      'small-group': 'Камерная группа и внимание мастера',
      'unified-pass': 'Единый абонемент на разных мастеров',
      'trial-entry': 'Пробный вход (2 занятия за 1 000 ₽)',
      'pass-freeze': 'Возможность заморозки абонемента',
      'unsure': UNSURE_OPTION_LABEL,
    },
  },
};

const LIMITS = {
  maxPayloadBytes: 12288,
  maxPayloadChars: 8192,
  minElapsedMs: 2500,
  maxListItems: 20,
  maxCustomLength: 300,
  maxFieldLength: 800,
  maxCommentLength: 1000,
  maxSourceLength: 250,
  rateLimitWindowSec: 60,
  maxNewWritesPerWindow: 25,
  maxTotalRequestsPerWindow: 120,
  responseIdCacheTtlSec: 6 * 60 * 60, // 6 часов (только как подсказка номера строки)
};

function getSpreadsheetId_() {
  const propId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  return (propId || DEFAULT_SPREADSHEET_ID).trim();
}

/**
 * Безопасная разовая проверка/подготовка листа из редактора Apps Script.
 * Нажмите «Выполнить» перед публикацией веб-приложения.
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

function getUtf8ByteLength_(str) {
  try {
    if (typeof Utilities !== 'undefined' && typeof Utilities.newBlob === 'function') {
      return Utilities.newBlob(str).getBytes().length;
    }
  } catch (_) {
    // fallback below
  }
  return unescape(encodeURIComponent(str)).length;
}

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
 * Нормализация пробелов (включая неразрывный пробел \u00A0) для сравнения подписей вариантов.
 */
function normalizeLabelComparison_(str) {
  return str.replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
}

function sanitizeCellText_(value, maxLength) {
  let str = cleanSegmentText_(value, maxLength);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }
  return str;
}

/**
 * Строгая валидация массива вариантов против разрешённой схемы версии опроса.
 * Неизвестные варианты или неверные типы отклоняются.
 */
function validateAndNormalizeOptionField_(items, customText, allowedMap, fieldName) {
  if (items !== undefined && items !== null && !Array.isArray(items)) {
    return {
      ok: false,
      code: 'INVALID_FIELD_TYPE',
      error: 'Некорректный формат поля ' + fieldName + '.',
    };
  }

  if (customText !== undefined && customText !== null && typeof customText !== 'string') {
    return {
      ok: false,
      code: 'INVALID_FIELD_TYPE',
      error: 'Некорректный формат текстового поля ' + fieldName + '.',
    };
  }

  // Строим lookup по ID и по нормализованной подписи
  const labelByNormalized = {};
  const allowedIds = Object.keys(allowedMap);
  for (let k = 0; k < allowedIds.length; k++) {
    const optId = allowedIds[k];
    const canonicalLabel = allowedMap[optId];
    labelByNormalized[normalizeLabelComparison_(canonicalLabel)] = canonicalLabel;
  }

  const parts = [];
  const seen = {};

  if (Array.isArray(items)) {
    if (items.length > LIMITS.maxListItems) {
      return {
        ok: false,
        code: 'TOO_MANY_OPTIONS',
        error: 'Слишком много выбранных вариантов в поле ' + fieldName + '.',
      };
    }

    for (let i = 0; i < items.length; i++) {
      if (typeof items[i] !== 'string') {
        return {
          ok: false,
          code: 'INVALID_OPTION',
          error: 'Некорректный тип варианта в поле ' + fieldName + '.',
        };
      }
      const rawItem = cleanSegmentText_(items[i], 200);
      if (!rawItem) continue;

      let canonical = null;
      if (Object.prototype.hasOwnProperty.call(allowedMap, rawItem)) {
        canonical = allowedMap[rawItem];
      } else {
        const normalized = normalizeLabelComparison_(rawItem);
        if (Object.prototype.hasOwnProperty.call(labelByNormalized, normalized)) {
          canonical = labelByNormalized[normalized];
        }
      }

      if (!canonical) {
        return {
          ok: false,
          code: 'INVALID_OPTION',
          error: 'Обнаружен неизвестный вариант ответа в поле ' + fieldName + '.',
        };
      }

      if (!seen[canonical]) {
        seen[canonical] = true;
        parts.push(canonical);
      }
    }
  }

  const custom = cleanSegmentText_(customText || '', LIMITS.maxCustomLength);
  if (custom) {
    parts.push('Свой вариант: ' + custom);
  }

  return {
    ok: true,
    value: sanitizeCellText_(parts.join('; '), LIMITS.maxFieldLength),
  };
}

/**
 * Ищет существующую строку с таким же responseId в колонке A («ID ответа»).
 * Если передана подсказка номера строки из кеша, сначала проверяет именно эту ячейку
 * в реальной таблице (O(1)). Никогда не подтверждает существование без проверки листа.
 */
function findVerifiedRowByResponseId_(sheet, responseId, cachedHintRow) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return 0;

  if (
    Number.isInteger(cachedHintRow) &&
    cachedHintRow >= 2 &&
    cachedHintRow <= lastRow
  ) {
    const hintVal = String(sheet.getRange(cachedHintRow, 1).getValue() || '').trim();
    if (hintVal === responseId) {
      return cachedHintRow;
    }
  }

  const values = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = values.length - 1; i >= 0; i--) {
    if (String(values[i][0] || '').trim() === responseId) {
      return i + 2;
    }
  }
  return 0;
}

function readCachedRowHint_(cache, key) {
  const raw = cache.get(key);
  if (!raw) return 0;
  try {
    const parsed = JSON.parse(raw);
    const num = Number(parsed && typeof parsed === 'object' ? parsed.rowNumber : raw);
    return Number.isInteger(num) && num >= 2 ? num : 0;
  } catch (_) {
    const num = Number(raw);
    return Number.isInteger(num) && num >= 2 ? num : 0;
  }
}

function writeCachedRowHint_(cache, key, rowNumber) {
  cache.put(
    key,
    JSON.stringify({ rowNumber: rowNumber }),
    LIMITS.responseIdCacheTtlSec
  );
}

function checkRateLimitCounter_(cache, prefix, maxLimit) {
  const bucket = Math.floor(Date.now() / (LIMITS.rateLimitWindowSec * 1000));
  const key = prefix + ':' + bucket;
  const current = Number(cache.get(key) || '0');
  if (current >= maxLimit) {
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

    if (
      !raw ||
      raw.length > LIMITS.maxPayloadChars ||
      getUtf8ByteLength_(raw) > LIMITS.maxPayloadBytes
    ) {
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

    // 4. Строгая проверка версии опроса
    const surveyVersion =
      data.surveyVersion === undefined ? 'v1.0' : String(data.surveyVersion || '').trim();
    if (!Object.prototype.hasOwnProperty.call(SURVEY_SCHEMAS, surveyVersion)) {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: 'UNSUPPORTED_VERSION',
        error: 'Неподдерживаемая версия опроса.',
      });
    }
    const schema = SURVEY_SCHEMAS[surveyVersion];

    // 5. Строгая валидация вариантов и текстовых полей
    if (data.comment !== undefined && data.comment !== null && typeof data.comment !== 'string') {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: 'INVALID_FIELD_TYPE',
        error: 'Некорректный формат комментария.',
      });
    }
    if (data.source !== undefined && data.source !== null && typeof data.source !== 'string') {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: 'INVALID_FIELD_TYPE',
        error: 'Некорректный формат источника перехода.',
      });
    }

    const practicesCheck = validateAndNormalizeOptionField_(
      data.practices,
      data.practicesCustom,
      schema.practices,
      'practices'
    );
    if (!practicesCheck.ok) {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: practicesCheck.code,
        error: practicesCheck.error,
      });
    }

    const needsCheck = validateAndNormalizeOptionField_(
      data.needs !== undefined ? data.needs : data.goals,
      data.needsCustom !== undefined ? data.needsCustom : data.goalsCustom,
      schema.needs,
      'needs'
    );
    if (!needsCheck.ok) {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: needsCheck.code,
        error: needsCheck.error,
      });
    }

    const conditionsCheck = validateAndNormalizeOptionField_(
      data.conditions,
      data.conditionsCustom,
      schema.conditions,
      'conditions'
    );
    if (!conditionsCheck.ok) {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: conditionsCheck.code,
        error: conditionsCheck.error,
      });
    }

    const practicesCell = practicesCheck.value;
    const needsCell = needsCheck.value;
    const conditionsCell = conditionsCheck.value;
    const commentCell = sanitizeCellText_(data.comment || '', LIMITS.maxCommentLength);
    const sourceCell = sanitizeCellText_(data.source || 'direct', LIMITS.maxSourceLength);

    if (!practicesCell && !needsCell && !conditionsCell && !commentCell) {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: 'EMPTY_ANSWERS',
        error: 'Опрос не содержит ни одного ответа.',
      });
    }

    // 6. Атомарная проверка заголовков, фактического наличия строки по responseId и запись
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

    // Общий защитный потолок от флуда (выше квоты новых записей, не мешает честному retry)
    if (!checkRateLimitCounter_(cache, 'rl_total', LIMITS.maxTotalRequestsPerWindow)) {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: 'RATE_LIMITED',
        error: 'Слишком много запросов за минуту. Повторите чуть позже.',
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
    const idCacheKey = 'id:' + responseId;
    const cachedHintRow = readCachedRowHint_(cache, idCacheKey);

    // Идемпотентность ВСЕГДА проверяется по реальному листу и ДО квоты новых записей!
    const existingRow = findVerifiedRowByResponseId_(sheet, responseId, cachedHintRow);
    if (existingRow > 0) {
      const existingDateVal = sheet.getRange(existingRow, 2).getValue();
      const existingRecordedAt =
        existingDateVal instanceof Date
          ? Utilities.formatDate(existingDateVal, timezone, DATE_DISPLAY_FORMAT)
          : undefined;

      writeCachedRowHint_(cache, idCacheKey, existingRow);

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

    // Квота новых записей применяется ТОЛЬКО к действительно новым строкам
    if (!checkRateLimitCounter_(cache, 'rl', LIMITS.maxNewWritesPerWindow)) {
      return jsonResponse_({
        ok: false,
        saved: false,
        code: 'RATE_LIMITED',
        error: 'Слишком много отправок за минуту. Повторите чуть позже.',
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
      surveyVersion,    // 8. Версия опроса
    ];

    const targetRow = sheet.getLastRow() + 1;
    if (targetRow > sheet.getMaxRows()) {
      sheet.insertRowsAfter(sheet.getMaxRows(), 100);
    }

    const targetRange = sheet.getRange(targetRow, 1, 1, EXPECTED_HEADERS.length);
    targetRange.setNumberFormats([ROW_NUMBER_FORMATS]);
    targetRange.setValues([rowValues]);
    SpreadsheetApp.flush();

    writeCachedRowHint_(cache, idCacheKey, targetRow);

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
