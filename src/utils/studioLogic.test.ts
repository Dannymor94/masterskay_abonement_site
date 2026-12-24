import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CORE_INSTRUCTORS,
  DEMAND_SURVEY_QUESTIONS,
  FAQ_ITEMS,
  MEDIA_ASSETS,
  PASS_OPTIONS,
  PRICING,
  SCHEDULE_DAYS,
  STUDIO_INFO,
  WEEKLY_SCHEDULE,
  formatRub,
} from '../data/studioData';
import {
  DEFAULT_SCHEDULE_FILTERS,
  buildBookingTelegramMessage,
  buildInstructorShareUrl,
  buildTelegramSalesUrl,
  filterScheduleSlots,
  formatInstructorCountLabel,
  formatOrdinal,
  getExternalInstructorNames,
  getNextInstructorIndex,
  isDefaultScheduleFilters,
  resolveInstructorIndexFromUrl,
  selectInstructorFilter,
} from './studioLogic';
import {
  DEFAULT_DEMAND_SURVEY_SCRIPT_URL,
  DEMAND_SURVEY_VERSION,
  EMPTY_DEMAND_SURVEY_DRAFT,
  buildDemandSurveyRecord,
  buildDemandSurveyTelegramUrl,
  buildTrafficSource,
  formatDemandSurveySummaryText,
  getAnsweredQuestionsCount,
  getDemandSurveyEndpointUrl,
  hasDemandSurveyAnswers,
  submitDemandSurveyToSheets,
  validateDemandSurveyDraft,
} from './demandSurvey';

test('studioData maintains single-source pricing, official Telegram contacts, WebP portraits, and exact schedule', () => {
  assert.equal(STUDIO_INFO.city, 'Ростов-на-Дону');
  assert.equal(STUDIO_INFO.telegramSalesUrl, 'https://t.me/masterskayayogi');
  assert.equal(STUDIO_INFO.telegramChannelUrl, 'https://t.me/yoga_rostov_mst');
  assert.equal(STUDIO_INFO.telegramSupportUrl, 'https://t.me/danavrata_deva');
  assert.equal(STUDIO_INFO.schedulePeriod, 'Постоянное расписание');

  assert.deepEqual(
    CORE_INSTRUCTORS.map((m) => m.name),
    ['Александр Исаев', 'Владимир Догадайло', 'Елена Медведева']
  );

  // Informational personal Telegram contacts match audit requirements
  assert.equal(CORE_INSTRUCTORS[0]?.links[0]?.href, 'https://t.me/isaev_psy');
  assert.equal(CORE_INSTRUCTORS[1]?.links[0]?.href, 'https://t.me/svobodaveli');
  assert.equal(CORE_INSTRUCTORS[2]?.links[0]?.href, 'https://t.me/kundalini_rnd');

  // All portraits point to optimized WebP with explicit dimensions
  for (const asset of Object.values(MEDIA_ASSETS)) {
    assert.ok(asset.src.endsWith('.webp'));
    assert.ok(asset.width > 0 && asset.height > 0);
  }

  // Single source of truth pricing
  assert.equal(formatRub(PRICING.trialPrice), '1\u00A0000\u00A0₽');
  assert.equal(formatRub(PRICING.singleClass), '900\u00A0₽');
  assert.equal(PASS_OPTIONS[0]?.price, PRICING.trialPrice);
  assert.equal(PASS_OPTIONS[1]?.price, PRICING.singleClass);
  assert.equal(PASS_OPTIONS[2]?.price, PRICING.pack4.price);
  assert.equal(PASS_OPTIONS[3]?.price, PRICING.pack8.price);
  assert.equal(PASS_OPTIONS[4]?.price, PRICING.pack12.price);

  assert.deepEqual(
    SCHEDULE_DAYS.map((d) => d.label),
    ['Все дни', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
  );
  assert.equal(WEEKLY_SCHEDULE.length, 40);
  assert.equal(WEEKLY_SCHEDULE.filter((s) => s.pass).length, 13);
  assert.equal(FAQ_ITEMS.length, 4);
  assert.equal(DEMAND_SURVEY_QUESTIONS.length, 3);
});

test('dynamic instructor count & ordinal helpers work for any roster size', () => {
  assert.equal(formatOrdinal(1), '01');
  assert.equal(formatOrdinal(9), '09');
  assert.equal(formatOrdinal(12), '12');

  assert.equal(formatInstructorCountLabel(1), '1 мастер');
  assert.equal(formatInstructorCountLabel(2), '2 мастера');
  assert.equal(formatInstructorCountLabel(3), '3 мастера');
  assert.equal(formatInstructorCountLabel(5), '5 мастеров');
  assert.equal(formatInstructorCountLabel(11), '11 мастеров');
  assert.equal(formatInstructorCountLabel(21), '21 мастер');
});

test('personal instructor deep links resolve query, alias, hash, and path reliably', () => {
  assert.equal(
    resolveInstructorIndexFromUrl('?master=elena-medvedeva', '', '/', CORE_INSTRUCTORS),
    2
  );
  assert.equal(
    resolveInstructorIndexFromUrl('?master=dogadaylo', '', '/', CORE_INSTRUCTORS),
    1
  );
  assert.equal(
    resolveInstructorIndexFromUrl('', '#master=isaev', '/', CORE_INSTRUCTORS),
    0
  );
  assert.equal(
    resolveInstructorIndexFromUrl('', '', '/master/elena', CORE_INSTRUCTORS),
    2
  );
  assert.equal(
    resolveInstructorIndexFromUrl('?master=unknown', '', '/', CORE_INSTRUCTORS),
    0
  );

  const shareUrl = buildInstructorShareUrl(
    'https://masterskaya.example',
    '/master/vladimir-dogadaylo',
    'elena-medvedeva'
  );
  assert.equal(
    shareUrl,
    'https://masterskaya.example/?master=elena-medvedeva#instructors'
  );
});

test('Telegram sales URLs prefill context cleanly for instructor, slot, pass, and consult', () => {
  const alex = CORE_INSTRUCTORS[0]!;
  const msgInstructor = buildBookingTelegramMessage({ kind: 'instructor', instructor: alex });
  assert.ok(msgInstructor.includes('Александр Исаев'));
  assert.ok(msgInstructor.includes(formatRub(PRICING.singleClass)));

  const telegramHref = buildTelegramSalesUrl(msgInstructor);
  assert.ok(telegramHref.startsWith('https://t.me/masterskayayogi?text='));
  assert.ok(decodeURIComponent(telegramHref).includes('Александр Исаев'));

  const trial = PASS_OPTIONS[0]!;
  const msgPass = buildBookingTelegramMessage({ kind: 'pass', pass: trial });
  assert.ok(msgPass.includes('2 пробных занятия'));
  assert.ok(msgPass.includes(formatRub(PRICING.trialPrice)));

  const passSlot = WEEKLY_SCHEDULE.find((s) => s.id === 'sat-1830-dogadaylo')!;
  const msgSlot = buildBookingTelegramMessage({ kind: 'slot', slot: passSlot });
  assert.ok(msgSlot.includes('Хатха-йога для начинающих'));
  assert.ok(msgSlot.includes('Владимир Догадайло'));

  const consultMsg = buildBookingTelegramMessage({
    kind: 'consult',
    sourceInstructor: CORE_INSTRUCTORS[2],
  });
  assert.ok(consultMsg.includes('Елена Медведева'));
});

test('filterScheduleSlots defaults to 13 pass-only slots and supports external instructors', () => {
  assert.equal(DEFAULT_SCHEDULE_FILTERS.passOnly, true);
  assert.equal(isDefaultScheduleFilters(DEFAULT_SCHEDULE_FILTERS), true);

  const defaultVisible = filterScheduleSlots(WEEKLY_SCHEDULE, DEFAULT_SCHEDULE_FILTERS);
  assert.equal(defaultVisible.length, 13);
  assert.ok(defaultVisible.every((s) => s.pass));

  const satPass = filterScheduleSlots(WEEKLY_SCHEDULE, {
    dayKey: 'sat',
    instructorId: 'all',
    passOnly: true,
  });
  assert.equal(satPass.length, 1);
  assert.equal(satPass[0]?.id, 'sat-1830-dogadaylo');

  const coreIds = CORE_INSTRUCTORS.map((i) => i.id);
  const externalNames = getExternalInstructorNames(WEEKLY_SCHEDULE);
  assert.ok(externalNames.includes('Анна Кулиш'));

  const annaFilter = selectInstructorFilter(DEFAULT_SCHEDULE_FILTERS, 'Анна Кулиш', coreIds);
  assert.equal(annaFilter.passOnly, false);
  const annaSlots = filterScheduleSlots(WEEKLY_SCHEDULE, annaFilter);
  assert.equal(annaSlots.length, 4);

  assert.equal(getNextInstructorIndex(0, 'prev', 3), 2);
  assert.equal(getNextInstructorIndex(2, 'next', 3), 0);
});

test('demandSurvey maps exact 8 columns, enforces anti-spam, and confirms save only on explicit server confirmation', async () => {
  assert.equal(hasDemandSurveyAnswers(EMPTY_DEMAND_SURVEY_DRAFT), false);
  assert.equal(getAnsweredQuestionsCount(EMPTY_DEMAND_SURVEY_DRAFT), 0);
  assert.ok(validateDemandSurveyDraft(EMPTY_DEMAND_SURVEY_DRAFT));

  const draft = {
    practices: ['hatha-beginner', 'yoga-nidra'],
    practicesCustom: 'Утренняя пранаяма',
    goals: ['stress-sleep'],
    goalsCustom: '',
    conditions: ['evening', 'unified-pass'],
    conditionsCustom: 'Малая группа до 10 человек',
    comment: 'Удобно по вторникам после 19:00',
    website: '',
  };

  assert.equal(hasDemandSurveyAnswers(draft), true);
  assert.equal(getAnsweredQuestionsCount(draft), 3);
  assert.equal(validateDemandSurveyDraft(draft), null);

  const source = buildTrafficSource({
    activeMaster: 'elena-medvedeva',
    search: '?master=elena-medvedeva&utm_source=telegram&utm_medium=channel',
    referrer: 'https://t.me/yoga_rostov_mst',
  });
  assert.equal(source, 'utm:telegram/channel | card:elena-medvedeva | ref:t.me');

  const record = buildDemandSurveyRecord(draft, {
    responseId: 'mst-test-123456',
    activeMaster: 'elena-medvedeva',
    search: '?master=elena-medvedeva',
    referrer: '',
    elapsedMs: 8500,
    now: new Date('2026-12-23T12:00:00.000Z'),
  });

  assert.equal(record.responseId, 'mst-test-123456');
  assert.equal(record.surveyVersion, DEMAND_SURVEY_VERSION);
  assert.equal(record.source, 'card:elena-medvedeva');
  assert.equal(record.comment, 'Удобно по вторникам после 19:00');
  assert.deepEqual(record.practices, [
    'Хатха-йога для начинающих',
    'Йога-нидра и глубокое расслабление',
  ]);
  assert.deepEqual(record.needs, ['Снять стресс, тревожность и выровнять сон']);

  const summary = formatDemandSurveySummaryText(record);
  assert.ok(summary.includes('Утренняя пранаяма'));
  assert.ok(summary.includes('Удобно по вторникам после 19:00'));

  const tgUrl = buildDemandSurveyTelegramUrl(record);
  assert.ok(tgUrl.startsWith('https://t.me/masterskayayogi?text='));

  const execUrl = 'https://script.google.com/macros/s/demo/exec';
  assert.equal(getDemandSurveyEndpointUrl(), DEFAULT_DEMAND_SURVEY_SCRIPT_URL);
  assert.ok(DEFAULT_DEMAND_SURVEY_SCRIPT_URL.endsWith('/exec'));

  // 1. Unconfigured endpoint must return honest unconfigured status (never saved!)
  const unconfigured = await submitDemandSurveyToSheets(record, '');
  assert.equal(unconfigured.status, 'unconfigured');

  // 2. Anti-spam: honeypot filled is rejected before network
  const spamHoneypot = await submitDemandSurveyToSheets(
    { ...record, website: 'https://spam.example' },
    execUrl
  );
  assert.equal(spamHoneypot.status, 'error');

  // 3. Anti-spam: submitted too fast (< 2500ms) is rejected
  const tooFast = await submitDemandSurveyToSheets({ ...record, elapsedMs: 400 }, execUrl);
  assert.equal(tooFast.status, 'error');

  // 4. Genuine confirmed save requires ok:true AND saved:true AND matching responseId
  const mockOkFetch = (async () =>
    new Response(
      JSON.stringify({
        ok: true,
        saved: true,
        responseId: record.responseId,
        recordedAt: '23.12.2026 23:00:00',
        rowNumber: 2,
      }),
      {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }
    )) as typeof fetch;
  const saved = await submitDemandSurveyToSheets(record, execUrl, mockOkFetch);
  assert.equal(saved.status, 'saved');

  // 5. Missing saved:true or mismatched responseId must NOT confirm success
  const mockAmbiguousFetch = (async () =>
    new Response(JSON.stringify({ ok: true, responseId: 'wrong-id' }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })) as typeof fetch;
  const ambiguous = await submitDemandSurveyToSheets(record, execUrl, mockAmbiguousFetch);
  assert.equal(ambiguous.status, 'error');

  // 6. Idempotent repeat of already-saved responseId confirms saved without creating a 2nd row
  const mockIdempotentFetch = (async () =>
    new Response(
      JSON.stringify({
        ok: true,
        saved: true,
        duplicate: true,
        responseId: record.responseId,
        rowNumber: 2,
      }),
      {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }
    )) as typeof fetch;
  const idempotent = await submitDemandSurveyToSheets(record, execUrl, mockIdempotentFetch);
  assert.equal(idempotent.status, 'saved');
  if (idempotent.status === 'saved') {
    assert.equal(idempotent.alreadySaved, true);
  }

  // 7. Sheet header mismatch from server returns honest error (never saved)
  const mockHeaderErrFetch = (async () =>
    new Response(
      JSON.stringify({
        ok: false,
        saved: false,
        code: 'HEADER_MISMATCH',
        error: 'Заголовки листа «Исследование спроса» не соответствуют ожидаемой структуре.',
      }),
      {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }
    )) as typeof fetch;
  const headerMismatch = await submitDemandSurveyToSheets(record, execUrl, mockHeaderErrFetch);
  assert.equal(headerMismatch.status, 'error');
  if (headerMismatch.status === 'error') {
    assert.equal(headerMismatch.code, 'HEADER_MISMATCH');
  }

  // 8. HTTP 500 error returns honest error status
  const mockErrFetch = (async () =>
    new Response('Server error', { status: 500 })) as typeof fetch;
  const failed = await submitDemandSurveyToSheets(record, execUrl, mockErrFetch);
  assert.equal(failed.status, 'error');
});
