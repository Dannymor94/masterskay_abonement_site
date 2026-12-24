import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { DEMAND_SURVEY_QUESTIONS } from '../data/studioData';

const GAS_PATH = path.resolve(process.cwd(), 'google-apps-script/demand-survey.gs');

interface MockSheet {
  name: string;
  rows: unknown[][];
  formats: string[][];
  maxRows: number;
  maxCols: number;
  frozenRows: number;
  getLastRow(): number;
  getMaxRows(): number;
  getMaxColumns(): number;
  insertRowsAfter(afterPosition: number, howMany: number): void;
  insertColumnsAfter(afterPosition: number, howMany: number): void;
  setFrozenRows(rows: number): void;
  getRange(row: number, col: number, numRows?: number, numCols?: number): {
    getValues(): unknown[][];
    getValue(): unknown;
    setValues(vals: unknown[][]): void;
    setNumberFormat(fmt: string): void;
    setNumberFormats(fmts: string[][]): void;
    setFontWeight(weight: string): void;
  };
}

function createMockSheet(name: string, initialRows: unknown[][] = [], maxCols = 26): MockSheet {
  const sheet: MockSheet = {
    name,
    rows: initialRows.map((r) => [...r]),
    formats: [],
    maxRows: 1000,
    maxCols,
    frozenRows: 0,
    getLastRow() {
      return this.rows.length;
    },
    getMaxRows() {
      return this.maxRows;
    },
    getMaxColumns() {
      return this.maxCols;
    },
    insertRowsAfter(_after: number, howMany: number) {
      this.maxRows += howMany;
    },
    insertColumnsAfter(_after: number, howMany: number) {
      this.maxCols += howMany;
    },
    setFrozenRows(rows: number) {
      this.frozenRows = rows;
    },
    getRange(row: number, col: number, numRows = 1, numCols = 1) {
      return {
        getValues: () => {
          const out: unknown[][] = [];
          for (let r = 0; r < numRows; r++) {
            const rowData = sheet.rows[row - 1 + r] ?? [];
            const slice: unknown[] = [];
            for (let c = 0; c < numCols; c++) {
              slice.push(rowData[col - 1 + c] ?? '');
            }
            out.push(slice);
          }
          return out;
        },
        getValue: () => (sheet.rows[row - 1] ?? [])[col - 1] ?? '',
        setValues: (vals: unknown[][]) => {
          for (let r = 0; r < vals.length; r++) {
            const targetIdx = row - 1 + r;
            if (!sheet.rows[targetIdx]) sheet.rows[targetIdx] = [];
            for (let c = 0; c < vals[r].length; c++) {
              sheet.rows[targetIdx][col - 1 + c] = vals[r][c];
            }
          }
        },
        setNumberFormat: (fmt: string) => {
          for (let r = 0; r < numRows; r++) {
            const targetIdx = row - 1 + r;
            if (!sheet.formats[targetIdx]) sheet.formats[targetIdx] = [];
            for (let c = 0; c < numCols; c++) {
              sheet.formats[targetIdx][col - 1 + c] = fmt;
            }
          }
        },
        setNumberFormats: (fmts: string[][]) => {
          for (let r = 0; r < fmts.length; r++) {
            const targetIdx = row - 1 + r;
            if (!sheet.formats[targetIdx]) sheet.formats[targetIdx] = [];
            for (let c = 0; c < fmts[r].length; c++) {
              sheet.formats[targetIdx][col - 1 + c] = fmts[r][c];
            }
          }
        },
        setFontWeight: () => {},
      };
    },
  };
  return sheet;
}

function createGasHarness(options?: {
  existingSheets?: MockSheet[];
  lockBusy?: boolean;
}) {
  const sheets = new Map<string, MockSheet>();
  const sheetOrder: string[] = [];
  const crmSheet = createMockSheet('CRM_Clients', [['Имя', 'Телефон']]);
  sheets.set(crmSheet.name, crmSheet);
  sheetOrder.push(crmSheet.name);

  for (const s of options?.existingSheets ?? []) {
    sheets.set(s.name, s);
    sheetOrder.push(s.name);
  }

  const cacheStore = new Map<string, string>();
  const logs: string[] = [];
  let openedSpreadsheetId = '';
  let lockReleasedCount = 0;
  let flushCount = 0;

  const context: Record<string, unknown> = {
    Logger: {
      log: (msg: string) => logs.push(String(msg)),
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: () => null,
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get: (k: string) => cacheStore.get(k) ?? null,
        put: (k: string, v: string) => cacheStore.set(k, v),
      }),
    },
    LockService: {
      getScriptLock: () => ({
        tryLock: () => !options?.lockBusy,
        releaseLock: () => {
          lockReleasedCount += 1;
        },
      }),
    },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: (text: string) => ({
        _text: text,
        setMimeType(mime: string) {
          return { text, mime };
        },
      }),
    },
    Utilities: {
      newBlob: (str: string) => ({
        getBytes: () => Array.from(Buffer.from(String(str), 'utf8')),
      }),
      formatDate: (date: Date, _tz: string, format: string) => {
        assert.equal(format, 'dd.MM.yyyy HH:mm:ss');
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${pad(date.getUTCDate())}.${pad(date.getUTCMonth() + 1)}.${date.getUTCFullYear()} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`;
      },
    },
    SpreadsheetApp: {
      flush: () => {
        flushCount += 1;
      },
      openById: (id: string) => {
        openedSpreadsheetId = id;
        return {
          getSpreadsheetTimeZone: () => 'Europe/Moscow',
          getNumSheets: () => sheetOrder.length,
          getSheetByName: (name: string) => sheets.get(name) ?? null,
          insertSheet: (name: string, index?: number) => {
            assert.equal(index, sheetOrder.length, 'New sheet must be appended at the end');
            const created = createMockSheet(name);
            sheets.set(name, created);
            sheetOrder.push(name);
            return created;
          },
        };
      },
    },
  };

  const code = fs.readFileSync(GAS_PATH, 'utf8');
  vm.createContext(context);
  vm.runInContext(code, context, { filename: 'demand-survey.gs' });

  const invokePost = (body: unknown) => {
    const raw = typeof body === 'string' ? body : JSON.stringify(body);
    const res = (context.doPost as (e: unknown) => { text: string; mime: string })({
      postData: { contents: raw },
    });
    assert.equal(res.mime, 'application/json');
    return JSON.parse(res.text) as Record<string, unknown>;
  };

  const invokeGet = () => {
    const res = (context.doGet as () => { text: string; mime: string })();
    assert.equal(res.mime, 'application/json');
    return JSON.parse(res.text) as Record<string, unknown>;
  };

  return {
    context,
    sheets,
    sheetOrder,
    crmSheet,
    cacheStore,
    logs,
    invokePost,
    invokeGet,
    getOpenedSpreadsheetId: () => openedSpreadsheetId,
    getLockReleasedCount: () => lockReleasedCount,
    getFlushCount: () => flushCount,
  };
}

test('GAS demand-survey.gs targets exact CRM spreadsheet, appends sheet at end, formats Date in 24h, allows identical visitor answers, and deduplicates strictly by responseId', () => {
  const harness = createGasHarness();

  // 1. Health check
  const getRes = harness.invokeGet();
  assert.equal(getRes.ok, true);
  assert.equal(getRes.sheet, 'Исследование спроса');

  // 2. Owner setup helper initializes sheet at end without dummy rows or touching CRM_Clients
  const setupMsg = (harness.context.setupDemandSurveySheet as () => string)();
  assert.ok(setupMsg.includes('Исследование спроса'));
  assert.equal(
    harness.getOpenedSpreadsheetId(),
    '1cjygLqqAtKQ3E0MEZc-JW0NB8U814qu-OB1z6bDLNJg'
  );
  assert.deepEqual(harness.sheetOrder, ['CRM_Clients', 'Исследование спроса']);
  const surveySheet = harness.sheets.get('Исследование спроса')!;
  assert.equal(surveySheet.getLastRow(), 1);
  assert.equal(surveySheet.frozenRows, 1);

  const basePayload = {
    responseId: 'mst-visitor1-abc123',
    practices: ['Хатха-йога для начинающих', 'unsure'],
    practicesCustom: '1-2 раза в неделю',
    needs: ['Снять стресс, тревожность и выровнять сон'],
    needsCustom: '',
    conditions: ['Вечер после работы (18:30–22:00)'],
    conditionsCustom: '',
    comment: '=HYPERLINK("http://evil.example","click")',
    source: 'card:elena-medvedeva',
    surveyVersion: 'v1.0',
    elapsedMs: 6200,
    website: '',
  };

  // 3. First submission saves 1 row with native Date & safe plain-text formats
  const first = harness.invokePost(basePayload);
  assert.equal(first.ok, true);
  assert.equal(first.saved, true);
  assert.equal(first.duplicate, false);
  assert.equal(first.rowNumber, 2);
  assert.equal(typeof first.recordedAt, 'string');
  assert.equal(surveySheet.getLastRow(), 2);

  const row2 = surveySheet.rows[1];
  assert.equal(row2[0], 'mst-visitor1-abc123');
  assert.equal(
    Object.prototype.toString.call(row2[1]),
    '[object Date]',
    'Column 2 must be native Date for Google Sheets analytics'
  );
  assert.ok(!Number.isNaN((row2[1] as Date).getTime()));
  assert.equal(row2[2], 'Хатха-йога для начинающих; Пока не знаю; Свой вариант: 1-2 раза в неделю');
  assert.equal(row2[5], '\'=HYPERLINK("http://evil.example","click")');
  assert.deepEqual(surveySheet.formats[1], [
    '@',
    'dd.MM.yyyy HH:mm:ss',
    '@',
    '@',
    '@',
    '@',
    '@',
    '@',
  ]);

  // 4. Repeat request with SAME responseId (hot cache) -> verified against real sheet, NO 2nd row
  const repeatCached = harness.invokePost(basePayload);
  assert.equal(repeatCached.ok, true);
  assert.equal(repeatCached.saved, true);
  assert.equal(repeatCached.duplicate, true);
  assert.equal(repeatCached.rowNumber, 2);
  assert.equal(repeatCached.recordedAt, first.recordedAt);
  assert.equal(surveySheet.getLastRow(), 2);

  // 5. Repeat request with SAME responseId after cache eviction -> scans sheet, NO 2nd row
  harness.cacheStore.clear();
  const repeatCold = harness.invokePost(basePayload);
  assert.equal(repeatCold.ok, true);
  assert.equal(repeatCold.saved, true);
  assert.equal(repeatCold.duplicate, true);
  assert.equal(repeatCold.rowNumber, 2);
  assert.equal(surveySheet.getLastRow(), 2);

  // 6. DIFFERENT visitor with IDENTICAL answers (new responseId) -> MUST be saved as row 3!
  const secondVisitor = harness.invokePost({
    ...basePayload,
    responseId: 'mst-visitor2-xyz789',
  });
  assert.equal(secondVisitor.ok, true);
  assert.equal(secondVisitor.saved, true);
  assert.equal(secondVisitor.duplicate, false);
  assert.equal(secondVisitor.rowNumber, 3);
  assert.equal(surveySheet.getLastRow(), 3);

  // 7. Existing CRM sheet completely untouched
  assert.deepEqual(harness.crmSheet.rows, [['Имя', 'Телефон']]);
});

test('GAS Regression #1: never confirms deleted row from cache alone — rewrites row when missing from sheet', () => {
  const harness = createGasHarness();
  const payload = {
    responseId: 'mst-deleted-row-001',
    practices: ['hatha-beginner'],
    needs: ['Пока не знаю'],
    conditions: ['trial-entry'],
    comment: '',
    source: 'direct',
    surveyVersion: 'v1.0',
    elapsedMs: 5000,
    website: '',
  };

  const first = harness.invokePost(payload);
  assert.equal(first.ok, true);
  assert.equal(first.saved, true);
  assert.equal(first.duplicate, false);
  assert.equal(first.rowNumber, 2);

  const surveySheet = harness.sheets.get('Исследование спроса')!;
  assert.equal(surveySheet.getLastRow(), 2);
  assert.ok(harness.cacheStore.has('id:mst-deleted-row-001'), 'Cache hint should be populated');

  // Simulate manual deletion of row 2 from Google Sheets while script cache is still warm!
  surveySheet.rows.splice(1, 1);
  assert.equal(surveySheet.getLastRow(), 1);

  // Retry same responseId -> MUST NOT falsely confirm duplicate from cache; MUST actually write row 2 again!
  const retryAfterDelete = harness.invokePost(payload);
  assert.equal(retryAfterDelete.ok, true);
  assert.equal(retryAfterDelete.saved, true);
  assert.equal(retryAfterDelete.duplicate, false);
  assert.equal(retryAfterDelete.rowNumber, 2);
  assert.equal(surveySheet.getLastRow(), 2);
  assert.equal(surveySheet.rows[1][0], 'mst-deleted-row-001');
});

test('GAS Regression #2: strictly rejects unknown options, unsupported versions, bad field types, and accepts every canonical UI option', () => {
  const harness = createGasHarness();
  const baseValid = {
    responseId: 'mst-schema-valid-01',
    practices: ['Хатха-йога для начинающих'],
    needs: ['Снять стресс, тревожность и выровнять сон'],
    conditions: ['Раннее утро (07:00–09:00)'],
    surveyVersion: 'v1.0',
    elapsedMs: 5000,
    website: '',
  };

  // Unknown options rejected cleanly
  const badPractice = harness.invokePost({
    ...baseValid,
    responseId: 'mst-bad-opt-001',
    practices: ['UNKNOWN_PRACTICE_ENUM'],
  });
  assert.equal(badPractice.ok, false);
  assert.equal(badPractice.saved, false);
  assert.equal(badPractice.code, 'INVALID_OPTION');

  const badNeed = harness.invokePost({
    ...baseValid,
    responseId: 'mst-bad-opt-002',
    needs: ['Несуществующая цель'],
  });
  assert.equal(badNeed.ok, false);
  assert.equal(badNeed.saved, false);
  assert.equal(badNeed.code, 'INVALID_OPTION');

  const badCondition = harness.invokePost({
    ...baseValid,
    responseId: 'mst-bad-opt-003',
    conditions: ['free-lifetime-pass'],
  });
  assert.equal(badCondition.ok, false);
  assert.equal(badCondition.saved, false);
  assert.equal(badCondition.code, 'INVALID_OPTION');

  // Unsupported survey version rejected cleanly
  const badVersion = harness.invokePost({
    ...baseValid,
    responseId: 'mst-bad-ver-001',
    surveyVersion: 'v9.9-unsupported',
  });
  assert.equal(badVersion.ok, false);
  assert.equal(badVersion.saved, false);
  assert.equal(badVersion.code, 'UNSUPPORTED_VERSION');

  // Invalid field type rejected cleanly
  const badType = harness.invokePost({
    ...baseValid,
    responseId: 'mst-bad-type-001',
    practices: 'not-an-array',
  });
  assert.equal(badType.ok, false);
  assert.equal(badType.saved, false);
  assert.equal(badType.code, 'INVALID_FIELD_TYPE');

  // Every single option from studioData.ts DEMAND_SURVEY_QUESTIONS + «Пока не знаю» must pass GAS validation!
  const allPractices = [
    ...DEMAND_SURVEY_QUESTIONS[0]!.options.map((o) => o.label),
    'Пока не знаю',
  ];
  const allNeeds = [
    ...DEMAND_SURVEY_QUESTIONS[1]!.options.map((o) => o.label),
    'Пока не знаю',
  ];
  const allConditions = [
    ...DEMAND_SURVEY_QUESTIONS[2]!.options.map((o) => o.label),
    'Пока не знаю',
  ];

  const allValidRes = harness.invokePost({
    responseId: 'mst-all-canonical-01',
    practices: allPractices,
    needs: allNeeds,
    conditions: allConditions,
    surveyVersion: 'v1.0',
    elapsedMs: 5000,
    website: '',
  });
  assert.equal(allValidRes.ok, true);
  assert.equal(allValidRes.saved, true);
  assert.equal(allValidRes.duplicate, false);
});

test('GAS Regression #3: exhausted new-write rate limit never blocks idempotent retry of already-saved responseId', () => {
  const harness = createGasHarness();

  // Save 1 initial response
  const original = {
    responseId: 'mst-saved-before-limit',
    practices: ['yoga-nidra'],
    needs: ['unsure'],
    conditions: ['weekend'],
    surveyVersion: 'v1.0',
    elapsedMs: 5000,
    website: '',
  };
  const first = harness.invokePost(original);
  assert.equal(first.ok, true);
  assert.equal(first.saved, true);
  assert.equal(first.rowNumber, 2);

  // Exhaust remaining 24 new writes in the current minute window (total 25 new writes)
  for (let i = 0; i < 24; i++) {
    const res = harness.invokePost({
      ...original,
      responseId: `mst-fill-quota-${String(i).padStart(3, '0')}`,
    });
    assert.equal(res.ok, true, `Write #${i + 2} should succeed within 25/min quota`);
  }

  // Brand-new responseId MUST now be blocked by RATE_LIMITED
  const blockedNew = harness.invokePost({
    ...original,
    responseId: 'mst-new-over-limit-99',
  });
  assert.equal(blockedNew.ok, false);
  assert.equal(blockedNew.saved, false);
  assert.equal(blockedNew.code, 'RATE_LIMITED');

  // Evict the ID hint from cache to test worst-case uncached retry under exhausted rate limit!
  harness.cacheStore.delete('id:mst-saved-before-limit');

  const retrySaved = harness.invokePost(original);
  assert.equal(retrySaved.ok, true, 'Retry of already-saved responseId must succeed even when write quota is exhausted');
  assert.equal(retrySaved.saved, true);
  assert.equal(retrySaved.duplicate, true);
  assert.equal(retrySaved.rowNumber, 2);
});

test('GAS demand-survey.gs rejects header mismatch, spam, bad payloads, and lock timeout without writing rows', () => {
  const badHeaderSheet = createMockSheet('Исследование спроса', [
    ['ID ответа', 'Дата', 'Направления', 'Потребности', 'Условия', 'Комментарий', 'Источник', 'Версия'],
  ]);
  const harness = createGasHarness({ existingSheets: [badHeaderSheet] });

  const validBody = {
    responseId: 'mst-valid-987654',
    practices: ['Хатха-йога для начинающих'],
    surveyVersion: 'v1.0',
    elapsedMs: 5000,
    website: '',
  };

  // Header mismatch must fail cleanly and write nothing
  const mismatch = harness.invokePost(validBody);
  assert.equal(mismatch.ok, false);
  assert.equal(mismatch.saved, false);
  assert.equal(mismatch.code, 'HEADER_MISMATCH');
  assert.equal(badHeaderSheet.getLastRow(), 1);

  // Anti-spam & malformed inputs
  assert.equal(harness.invokePost({ ...validBody, website: 'http://bot.ru' }).code, 'SPAM_REJECTED');
  assert.equal(harness.invokePost({ ...validBody, website: 123 }).code, 'SPAM_REJECTED');
  assert.equal(harness.invokePost({ ...validBody, elapsedMs: 900 }).code, 'TOO_FAST');
  assert.equal(harness.invokePost({ ...validBody, responseId: 'bad!' }).code, 'INVALID_RESPONSE_ID');
  assert.equal(harness.invokePost({ responseId: 'mst-empty-12345', elapsedMs: 5000 }).code, 'EMPTY_ANSWERS');
  assert.equal(harness.invokePost([1, 2, 3]).code, 'INVALID_PAYLOAD');
  assert.equal(harness.invokePost('{bad json').code, 'INVALID_JSON');

  // Lock timeout returns explicit LOCK_TIMEOUT and never releases an unacquired lock
  const busyHarness = createGasHarness({ lockBusy: true });
  const locked = busyHarness.invokePost(validBody);
  assert.equal(locked.ok, false);
  assert.equal(locked.saved, false);
  assert.equal(locked.code, 'LOCK_TIMEOUT');
  assert.equal(busyHarness.getLockReleasedCount(), 0);
});
