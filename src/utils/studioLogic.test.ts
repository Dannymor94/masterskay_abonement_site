import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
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
  type CoreInstructor,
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
  getUpcomingDayGroups,
  isDefaultScheduleFilters,
  resolveInstructorIndexFromUrl,
  selectInstructorFilter,
  type DaySlotGroup,
} from './studioLogic';
import {
  DEFAULT_DEMAND_SURVEY_SCRIPT_URL,
  DEMAND_SURVEY_TIMEOUT_MS,
  DEMAND_SURVEY_UNSURE_OPTION_ID,
  DEMAND_SURVEY_UNSURE_OPTION_LABEL,
  DEMAND_SURVEY_VERSION,
  EMPTY_DEMAND_SURVEY_DRAFT,
  buildDemandSurveyRecord,
  buildDemandSurveyTelegramUrl,
  buildTrafficSource,
  formatDemandSurveySummaryText,
  getAnsweredQuestionsCount,
  getDemandSurveyEndpointUrl,
  getFriendlySurveyErrorMessage,
  hasDemandSurveyAnswers,
  submitDemandSurveyToSheets,
  validateDemandSurveyDraft,
} from './demandSurvey';
import { InstructorsShowcase } from '../components/InstructorsShowcase';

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

test('dynamic instructor count & ordinal helpers work for any roster size including 0', () => {
  assert.equal(formatOrdinal(1), '01');
  assert.equal(formatOrdinal(9), '09');
  assert.equal(formatOrdinal(12), '12');

  assert.equal(formatInstructorCountLabel(0), '0 мастеров');
  assert.equal(formatInstructorCountLabel(1), '1 мастер');
  assert.equal(formatInstructorCountLabel(2), '2 мастера');
  assert.equal(formatInstructorCountLabel(3), '3 мастера');
  assert.equal(formatInstructorCountLabel(5), '5 мастеров');
  assert.equal(formatInstructorCountLabel(11), '11 мастеров');
  assert.equal(formatInstructorCountLabel(21), '21 мастер');
});

test('InstructorsShowcase renders safely for 0, 1, 3, and 5 instructors without crashes', () => {
  const noop = () => {};

  // 0 instructors -> editorial empty state
  const emptyHtml = renderToStaticMarkup(
    React.createElement(InstructorsShowcase, {
      instructors: [],
      activeIndex: 0,
      onSelectIndex: noop,
      isEvening: false,
      onBookInstructor: noop,
      onShowInstructorSchedule: noop,
      onOpenConsult: noop,
    })
  );
  assert.ok(emptyHtml.includes('data-testid="instructors-empty-state"'));
  assert.ok(emptyHtml.includes('Состав преподавателей обновляется'));

  // 1 instructor -> hides prev/next controls
  const singleHtml = renderToStaticMarkup(
    React.createElement(InstructorsShowcase, {
      instructors: [CORE_INSTRUCTORS[0]!],
      activeIndex: 0,
      onSelectIndex: noop,
      isEvening: false,
      onBookInstructor: noop,
      onShowInstructorSchedule: noop,
    })
  );
  assert.ok(singleHtml.includes('Александр Исаев'));
  assert.ok(singleHtml.includes('data-testid="mobile-instructor-header"'));
  assert.ok(!singleHtml.includes('data-testid="mobile-instructor-switcher"'));

  // 3 instructors -> mobile header + expandable bio + instructor switcher
  const tripleHtml = renderToStaticMarkup(
    React.createElement(InstructorsShowcase, {
      instructors: CORE_INSTRUCTORS,
      activeIndex: 1,
      onSelectIndex: noop,
      isEvening: true,
      onBookInstructor: noop,
      onShowInstructorSchedule: noop,
    })
  );
  assert.ok(tripleHtml.includes('Владимир Догадайло'));
  assert.ok(tripleHtml.includes('data-testid="mobile-instructor-header"'));
  assert.ok(tripleHtml.includes('data-testid="toggle-bio-expand"'));
  assert.ok(tripleHtml.includes('data-testid="mobile-instructor-switcher"'));

  // 5 instructors -> scales dynamically
  const fiveInstructors: CoreInstructor[] = [
    ...CORE_INSTRUCTORS,
    { ...CORE_INSTRUCTORS[0]!, id: 'guest-4', name: 'Мария Соколова', firstName: 'Мария' },
    { ...CORE_INSTRUCTORS[1]!, id: 'guest-5', name: 'Иван Петров', firstName: 'Иван' },
  ];
  const fiveHtml = renderToStaticMarkup(
    React.createElement(InstructorsShowcase, {
      instructors: fiveInstructors,
      activeIndex: 4,
      onSelectIndex: noop,
      isEvening: false,
      onBookInstructor: noop,
      onShowInstructorSchedule: noop,
    })
  );
  assert.ok(fiveHtml.includes('Иван Петров'));
  assert.ok(fiveHtml.includes('5 мастеров'));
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

test('filterScheduleSlots and getUpcomingDayGroups work cleanly across week wrap-around', () => {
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

  // Upcoming days starting on Sunday (2026-12-27 is Sunday) should pick Sun -> Mon!
  const dayGroups: DaySlotGroup[] = (['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const).map(
    (key) => ({
      key,
      label: key,
      slots: defaultVisible.filter((s) => s.dayKey === key),
    })
  );
  const sundayDate = new Date(2026, 11, 27, 10, 0, 0);
  const upcoming = getUpcomingDayGroups(dayGroups, 2, sundayDate);
  assert.deepEqual(
    upcoming.map((g) => g.key),
    ['sun', 'mon']
  );
  assert.equal(upcoming[0]?.isToday, true);
  assert.equal(upcoming[1]?.isTomorrow, true);
});

test('buildTrafficSource never falsely attributes default master on direct visit', () => {
  // Plain direct visit without deep link or explicit selection -> strictly 'direct'
  assert.equal(
    buildTrafficSource({
      selectedMaster: null,
      search: '',
      referrer: '',
    }),
    'direct'
  );

  // Explicit deep link -> 'card:<master>'
  assert.equal(
    buildTrafficSource({
      selectedMaster: null,
      search: '?master=elena-medvedeva&utm_source=telegram&utm_medium=channel',
      referrer: 'https://t.me/yoga_rostov_mst',
    }),
    'utm:telegram/channel | card:elena-medvedeva | ref:t.me'
  );

  // Explicit active visitor selection without deep link -> 'selected:<master>'
  assert.equal(
    buildTrafficSource({
      selectedMaster: 'vladimir-dogadaylo',
      search: '',
      referrer: '',
    }),
    'selected:vladimir-dogadaylo'
  );

  // Deep link + active switch to another master -> both recorded cleanly
  assert.equal(
    buildTrafficSource({
      selectedMaster: 'vladimir-dogadaylo',
      search: '?master=elena-medvedeva',
      referrer: '',
    }),
    'card:elena-medvedeva | selected:vladimir-dogadaylo'
  );
});

test('demandSurvey supports Unsure option, 15s timeout, friendly non-technical errors, and strict confirmation', async () => {
  assert.equal(hasDemandSurveyAnswers(EMPTY_DEMAND_SURVEY_DRAFT), false);
  assert.equal(getAnsweredQuestionsCount(EMPTY_DEMAND_SURVEY_DRAFT), 0);
  assert.ok(validateDemandSurveyDraft(EMPTY_DEMAND_SURVEY_DRAFT));
  assert.equal(DEMAND_SURVEY_TIMEOUT_MS, 15_000);

  const draft = {
    practices: ['hatha-beginner', 'yoga-nidra'],
    practicesCustom: 'Утренняя пранаяма',
    goals: [DEMAND_SURVEY_UNSURE_OPTION_ID],
    goalsCustom: '',
    conditions: ['evening', 'unified-pass'],
    conditionsCustom: 'Малая группа до 10 человек',
    comment: 'Удобно по вторникам после 19:00',
    website: '',
  };

  assert.equal(hasDemandSurveyAnswers(draft), true);
  assert.equal(getAnsweredQuestionsCount(draft), 3);
  assert.equal(validateDemandSurveyDraft(draft), null);

  const record = buildDemandSurveyRecord(draft, {
    responseId: 'mst-test-123456',
    selectedMaster: null,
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
  assert.deepEqual(record.needs, [DEMAND_SURVEY_UNSURE_OPTION_LABEL]);

  const summary = formatDemandSurveySummaryText(record);
  assert.ok(summary.includes('Утренняя пранаяма'));
  assert.ok(summary.includes('Пока не знаю'));
  assert.ok(summary.includes('Удобно по вторникам после 19:00'));

  const tgUrl = buildDemandSurveyTelegramUrl(record);
  assert.ok(tgUrl.startsWith('https://t.me/masterskayayogi?text='));

  const execUrl = 'https://script.google.com/macros/s/demo/exec';
  assert.equal(getDemandSurveyEndpointUrl(), DEFAULT_DEMAND_SURVEY_SCRIPT_URL);
  assert.ok(DEFAULT_DEMAND_SURVEY_SCRIPT_URL.endsWith('/exec'));

  // Friendly error messages must NEVER expose technical GAS/HTTP/env jargon
  const forbiddenTechnicalTerms = ['Apps Script', 'VITE_', '/exec', 'HTTP', 'CORS', 'JSON'];
  const errorCodes = [
    'TOO_FAST',
    'RATE_LIMITED',
    'LOCK_TIMEOUT',
    'TIMEOUT',
    'EMPTY_ANSWERS',
    'SPAM_REJECTED',
    'INVALID_OPTION',
    'UNSUPPORTED_VERSION',
    'SERVER_ERROR',
    'NETWORK_ERROR',
  ];
  for (const code of errorCodes) {
    const msg = getFriendlySurveyErrorMessage(code);
    for (const term of forbiddenTechnicalTerms) {
      assert.ok(!msg.includes(term), `Error copy for ${code} must not leak "${term}"`);
    }
  }

  // 1. Unconfigured endpoint returns honest unconfigured status (no technical jargon)
  const unconfigured = await submitDemandSurveyToSheets(record, '');
  assert.equal(unconfigured.status, 'unconfigured');
  if (unconfigured.status === 'unconfigured') {
    for (const term of forbiddenTechnicalTerms) {
      assert.ok(!unconfigured.reason.includes(term));
    }
  }

  // 2. AbortController timeout triggers cleanly when server hangs
  const hangingFetch = ((_input: RequestInfo | URL, init?: RequestInit) =>
    new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => {
        const err = new Error('The operation was aborted');
        err.name = 'AbortError';
        reject(err);
      });
    })) as typeof fetch;

  const timedOut = await submitDemandSurveyToSheets(record, execUrl, hangingFetch, 35);
  assert.equal(timedOut.status, 'error');
  if (timedOut.status === 'error') {
    assert.equal(timedOut.code, 'TIMEOUT');
    assert.ok(timedOut.message.includes('15 секунд'));
  }

  // 3. Anti-spam: honeypot filled & too fast rejected before network
  const spamHoneypot = await submitDemandSurveyToSheets(
    { ...record, website: 'https://spam.example' },
    execUrl
  );
  assert.equal(spamHoneypot.status, 'error');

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

  // 6. HTTP 500 returns honest friendly error (no HTTP status leaked to visitor)
  const mockErrFetch = (async () =>
    new Response('Server error', { status: 500 })) as typeof fetch;
  const failed = await submitDemandSurveyToSheets(record, execUrl, mockErrFetch);
  assert.equal(failed.status, 'error');
  if (failed.status === 'error') {
    assert.ok(!failed.message.includes('500'));
    assert.ok(!failed.message.includes('HTTP'));
  }
});
