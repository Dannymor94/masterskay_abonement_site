import type { CoreInstructorId, DayKey, ScheduleSlot } from '../data/studioData';

export interface ScheduleFilterState {
  dayKey: 'all' | DayKey;
  instructorId: 'all' | CoreInstructorId | (string & {});
  passOnly: boolean;
}

export const DEFAULT_SCHEDULE_FILTERS: ScheduleFilterState = {
  dayKey: 'all',
  instructorId: 'all',
  passOnly: true,
};

export function isDefaultScheduleFilters(filters: ScheduleFilterState): boolean {
  return (
    filters.dayKey === DEFAULT_SCHEDULE_FILTERS.dayKey &&
    filters.instructorId === DEFAULT_SCHEDULE_FILTERS.instructorId &&
    filters.passOnly === DEFAULT_SCHEDULE_FILTERS.passOnly
  );
}

export function getExternalInstructorNames(slots: ScheduleSlot[]): string[] {
  const names = new Set<string>();
  for (const slot of slots) {
    if (!slot.instructorId) {
      names.add(slot.instructorName);
    }
  }
  return Array.from(names).sort((a, b) => a.localeCompare(b, 'ru'));
}

export function selectInstructorFilter(
  current: ScheduleFilterState,
  nextInstructor: string,
  coreInstructorIds: readonly string[]
): ScheduleFilterState {
  const isExternal =
    nextInstructor !== 'all' && !coreInstructorIds.includes(nextInstructor);
  return {
    ...current,
    instructorId: nextInstructor,
    passOnly: isExternal ? false : current.passOnly,
  };
}

export interface BookingFormValues {
  name: string;
  phone: string;
  note: string;
}

export interface BookingValidationErrors {
  name?: string;
  phone?: string;
}

export interface BookingSubmissionRecord {
  id: string;
  contextTitle: string;
  contextMeta: string;
  guestName: string;
  phone: string;
  note: string;
  isPassBooking: boolean;
  createdAt: string;
}

export function getNextInstructorIndex(
  currentIndex: number,
  direction: 'prev' | 'next',
  total: number
): number {
  if (total <= 0) return 0;
  return direction === 'next'
    ? (currentIndex + 1) % total
    : (currentIndex - 1 + total) % total;
}

export function filterScheduleSlots(
  slots: ScheduleSlot[],
  filters: ScheduleFilterState
): ScheduleSlot[] {
  return slots.filter((slot) => {
    if (filters.dayKey !== 'all' && slot.dayKey !== filters.dayKey) {
      return false;
    }
    if (
      filters.instructorId !== 'all' &&
      slot.instructorId !== filters.instructorId &&
      slot.instructorName !== filters.instructorId
    ) {
      return false;
    }
    if (filters.passOnly && !slot.pass) {
      return false;
    }
    return true;
  });
}

export function formatRussianPhone(input: string): string {
  const rawDigits = input.replace(/\D/g, '');
  if (!rawDigits) return '';

  let normalized = rawDigits;
  if (normalized.startsWith('8') || normalized.startsWith('7')) {
    normalized = normalized.slice(1);
  }
  normalized = normalized.slice(0, 10);

  let formatted = '+7';
  if (normalized.length > 0) {
    formatted += ` (${normalized.slice(0, 3)}`;
  }
  if (normalized.length >= 3) {
    formatted += ')';
  }
  if (normalized.length > 3) {
    formatted += ` ${normalized.slice(3, 6)}`;
  }
  if (normalized.length > 6) {
    formatted += `-${normalized.slice(6, 8)}`;
  }
  if (normalized.length > 8) {
    formatted += `-${normalized.slice(8, 10)}`;
  }

  return formatted;
}

export function validateBookingForm(
  values: BookingFormValues
): BookingValidationErrors {
  const errors: BookingValidationErrors = {};
  if (values.name.trim().length < 2) {
    errors.name = 'Подскажите, пожалуйста, как к вам обращаться';
  }

  const digits = values.phone.replace(/\D/g, '');
  if (!digits) {
    errors.phone = 'Укажите номер телефона для подтверждения записи';
  } else if (digits.length < 11) {
    errors.phone = 'Введите полный номер телефона в формате +7 (9XX) XXX-XX-XX';
  }

  return errors;
}

export function buildMailtoBookingHref(
  email: string,
  contextTitle: string,
  contextMeta: string,
  guestName: string,
  phone: string,
  note: string
): string {
  const subject = `Запись в Мастерскую: ${contextTitle}`;
  const lines = [
    `Здравствуйте! Прошу подтвердить запись: ${contextTitle}.`,
    `Детали: ${contextMeta}`,
    `Имя: ${guestName}`,
    `Телефон: ${phone}`,
  ];
  if (note.trim()) {
    lines.push(`Комментарий: ${note.trim()}`);
  }
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
    lines.join('\n')
  )}`;
}
