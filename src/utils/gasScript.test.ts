import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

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
    practices: ['Хатха-йога для начинающих', '-растяжка'],
    practicesCustom: '1-2 раза в неделю',
    needs: ['Снять стресс, тревожность и выровнять сон'],
    needsCustom: '',
    conditions: ['Вечер в будни (после 18:30)'],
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
  assert.equal(row2[2], 'Хатха-йога для начинающих; -растяжка; Свой вариант: 1-2 раза в неделю');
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

  // 4. Repeat request with SAME responseId (hot cache) -> idempotent confirmation, NO 2nd row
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

test('GAS demand-survey.gs rejects header mismatch, spam, bad payloads, and lock timeout without writing rows', () => {
  const badHeaderSheet = createMockSheet('Исследование спроса', [
    ['ID ответа', 'Дата', 'Направления', 'Потребности', 'Условия', 'Комментарий', 'Источник', 'Версия'],
  ]);
  const harness = createGasHarness({ existingSheets: [badHeaderSheet] });

  const validBody = {
    responseId: 'mst-valid-987654',
    practices: ['Хатха-йога'],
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
