import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CORE_INSTRUCTORS,
  PASS_OPTIONS,
  SCHEDULE_DAYS,
  STUDIO_INFO,
  WEEKLY_SCHEDULE,
  FAQ_ITEMS,
} from '../data/studioData';
import {
  buildMailtoBookingHref,
  DEFAULT_SCHEDULE_FILTERS,
  filterScheduleSlots,
  formatRussianPhone,
  getExternalInstructorNames,
  getNextInstructorIndex,
  isDefaultScheduleFilters,
  selectInstructorFilter,
  validateBookingForm,
} from './studioLogic';

test('studioData preserves exact Rostov-on-Don masters, 40 weekly slots (13 pass), passes, and 4 FAQs', () => {
  assert.equal(STUDIO_INFO.city, 'Ростов-на-Дону');
  assert.equal(STUDIO_INFO.adminPhoneDisplay, '8 (938) 100-57-57');
  assert.deepEqual(
    CORE_INSTRUCTORS.map((m) => m.name),
    ['Александр Исаев', 'Владимир Догадайло', 'Елена Медведева']
  );
  assert.equal(STUDIO_INFO.schedulePeriod, 'Постоянное расписание');
  assert.deepEqual(
    SCHEDULE_DAYS.map((d) => d.label),
    ['Все дни', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
  );
  assert.equal(WEEKLY_SCHEDULE.length, 40);
  const passCount = WEEKLY_SCHEDULE.filter((s) => s.pass).length;
  assert.equal(passCount, 13);
  const sunNidra = WEEKLY_SCHEDULE.find((s) => s.id === 'sun-0930-isaev');
  assert.equal(sunNidra?.title, 'Хатха-йога + Нидра');
  assert.equal(PASS_OPTIONS.length, 5);
  assert.equal(FAQ_ITEMS.length, 4);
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

  const vladimirAll = filterScheduleSlots(WEEKLY_SCHEDULE, {
    dayKey: 'all',
    instructorId: 'vladimir-dogadaylo',
    passOnly: false,
  });
  assert.equal(vladimirAll.length, 3);

  const coreIds = CORE_INSTRUCTORS.map((i) => i.id);
  const externalNames = getExternalInstructorNames(WEEKLY_SCHEDULE);
  assert.ok(externalNames.includes('Анна Кулиш'));

  const annaFilter = selectInstructorFilter(DEFAULT_SCHEDULE_FILTERS, 'Анна Кулиш', coreIds);
  assert.equal(annaFilter.passOnly, false);
  assert.equal(isDefaultScheduleFilters(annaFilter), false);
  const annaSlots = filterScheduleSlots(WEEKLY_SCHEDULE, annaFilter);
  assert.equal(annaSlots.length, 4);
  assert.ok(annaSlots.every((s) => s.instructorName === 'Анна Кулиш'));

  const elenaPass = filterScheduleSlots(WEEKLY_SCHEDULE, {
    dayKey: 'all',
    instructorId: 'elena-medvedeva',
    passOnly: true,
  });
  assert.equal(elenaPass.length, 2);
  assert.ok(elenaPass.every((s) => s.title === 'Кундалини-йога' && s.pass));

  // Alexander's Friday "Чай с психологом" is pass: false, so passOnly excludes it
  const alexFriAll = filterScheduleSlots(WEEKLY_SCHEDULE, {
    dayKey: 'fri',
    instructorId: 'alexander-isaev',
    passOnly: false,
  });
  const alexFriPass = filterScheduleSlots(WEEKLY_SCHEDULE, {
    dayKey: 'fri',
    instructorId: 'alexander-isaev',
    passOnly: true,
  });
  assert.equal(alexFriAll.length, 3);
  assert.equal(alexFriPass.length, 2);
});

test('formatRussianPhone applies +7 mask cleanly from 8, 7, or 9 prefixes', () => {
  assert.equal(formatRussianPhone(''), '');
  assert.equal(formatRussianPhone('9381005757'), '+7 (938) 100-57-57');
  assert.equal(formatRussianPhone('89381005757'), '+7 (938) 100-57-57');
  assert.equal(formatRussianPhone('+7 (918) 534-03-11'), '+7 (918) 534-03-11');
  assert.equal(formatRussianPhone('8938100'), '+7 (938) 100');
});

test('validateBookingForm enforces Russian name and full 11-digit phone number', () => {
  const empty = validateBookingForm({ name: '', phone: '', note: '' });
  assert.ok(empty.name);
  assert.ok(empty.phone);

  const shortPhone = validateBookingForm({
    name: 'Светлана',
    phone: '+7 (938) 100',
    note: '',
  });
  assert.equal(shortPhone.name, undefined);
  assert.ok(shortPhone.phone);

  const valid = validateBookingForm({
    name: 'Светлана',
    phone: '+7 (938) 100-57-57',
    note: 'Первый раз',
  });
  assert.deepEqual(valid, {});
});

test('getNextInstructorIndex and buildMailtoBookingHref work cleanly', () => {
  assert.equal(getNextInstructorIndex(0, 'prev', 3), 2);
  assert.equal(getNextInstructorIndex(2, 'next', 3), 0);

  const mailto = buildMailtoBookingHref(
    STUDIO_INFO.email,
    '2 пробных занятия',
    '1 000 ₽ · 14 дней',
    'Анна',
    '+7 (938) 100-57-57',
    ''
  );
  assert.ok(mailto.startsWith('mailto:aisaev20@mail.ru?subject='));
  assert.ok(decodeURIComponent(mailto).includes('2 пробных занятия'));
});
