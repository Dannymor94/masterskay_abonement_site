import {
  formatRub,
  PRICING,
  STUDIO_INFO,
  type CoreInstructor,
  type CoreInstructorId,
  type DayKey,
  type PassOption,
  type ScheduleSlot,
} from '../data/studioData';

export interface ScheduleFilterState {
  dayKey: 'all' | DayKey;
  instructorId: 'all' | CoreInstructorId | (string & {});
  passOnly: boolean;
}

export type TelegramBookingTarget =
  | { kind: 'instructor'; instructor: CoreInstructor }
  | { kind: 'slot'; slot: ScheduleSlot }
  | { kind: 'pass'; pass: PassOption }
  | { kind: 'consult'; sourceInstructor?: CoreInstructor };

export const DEFAULT_SCHEDULE_FILTERS: ScheduleFilterState = {
  dayKey: 'all',
  instructorId: 'all',
  passOnly: true,
};

export function formatOrdinal(oneBasedNumber: number): string {
  return oneBasedNumber < 10 ? `0${oneBasedNumber}` : String(oneBasedNumber);
}

export function formatInstructorCountLabel(count: number): string {
  const mod100 = count % 100;
  const mod10 = count % 10;
  if (mod100 >= 11 && mod100 <= 14) return `${count} мастеров`;
  if (mod10 === 1) return `${count} мастер`;
  if (mod10 >= 2 && mod10 <= 4) return `${count} мастера`;
  return `${count} мастеров`;
}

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

/**
 * Resolves personal instructor card deep link from query (?master=...),
 * hash (#master/...), or pathname (/master/...).
 * Works cleanly across static deployments and page reloads.
 */
export function resolveInstructorIndexFromUrl(
  search: string,
  hash: string,
  pathname: string,
  instructors: readonly CoreInstructor[]
): number {
  if (instructors.length === 0) return 0;

  let candidate: string | null = null;

  try {
    const params = new URLSearchParams(search);
    candidate = params.get('master') ?? params.get('instructor');
  } catch {
    candidate = null;
  }

  if (!candidate && hash) {
    const hashMatch = hash.match(/^#(?:master|instructor)[/=]([a-z0-9-]+)$/i);
    if (hashMatch?.[1]) {
      candidate = hashMatch[1];
    }
  }

  if (!candidate && pathname) {
    const pathMatch = pathname.match(/\/(?:master|instructor)\/([a-z0-9-]+)\/?$/i);
    if (pathMatch?.[1]) {
      candidate = pathMatch[1];
    }
  }

  if (!candidate) return 0;

  const normalized = candidate.trim().toLowerCase();
  const idx = instructors.findIndex(
    (inst) =>
      inst.id.toLowerCase() === normalized ||
      inst.aliases.some((alias) => alias.toLowerCase() === normalized)
  );

  return idx >= 0 ? idx : 0;
}

export function buildInstructorShareUrl(
  origin: string,
  pathname: string,
  instructorId: string
): string {
  const cleanOrigin = origin.replace(/\/$/, '');
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const basePath = cleanPath.replace(/\/(?:master|instructor)\/[a-z0-9-]+\/?$/i, '') || '/';
  return `${cleanOrigin}${basePath}?master=${encodeURIComponent(instructorId)}#instructors`;
}

export function buildTelegramSalesUrl(
  message: string,
  baseUrl: string = STUDIO_INFO.telegramSalesUrl
): string {
  const cleanBase = baseUrl.replace(/\/$/, '');
  const trimmed = message.trim();
  if (!trimmed) return cleanBase;
  return `${cleanBase}?text=${encodeURIComponent(trimmed)}`;
}

export function buildBookingTelegramMessage(
  target: TelegramBookingTarget,
  customNote = ''
): string {
  const lines: string[] = [];

  if (target.kind === 'instructor') {
    lines.push(
      `Здравствуйте! Хочу записаться на занятие к преподавателю ${target.instructor.name} (${target.instructor.specialtyLine}).`
    );
    lines.push(
      `Подскажите, пожалуйста, ближайший свободный слот и условия входа (единый абонемент / разовое ${formatRub(PRICING.singleClass)}).`
    );
  } else if (target.kind === 'slot') {
    if (target.slot.pass) {
      lines.push(
        `Здравствуйте! Хочу записаться на занятие «${target.slot.title}» (${target.slot.dayName}, ${target.slot.timeRange}) к преподавателю ${target.slot.instructorName}.`
      );
      lines.push('Формат: по единому абонементу / пробному / разовому.');
    } else {
      lines.push(
        `Здравствуйте! Хочу уточнить запись и стоимость практики «${target.slot.title}» (${target.slot.dayName}, ${target.slot.timeRange}, преподаватель — ${target.slot.instructorName}).`
      );
    }
  } else if (target.kind === 'pass') {
    lines.push(
      `Здравствуйте! Хочу оформить «${target.pass.title}» (${target.pass.priceLabel}) в центре практик «Мастерская».`
    );
    lines.push('Подскажите, пожалуйста, как оплатить и записаться на первое занятие.');
  } else {
    if (target.sourceInstructor) {
      lines.push(
        `Здравствуйте! Смотрю визитку преподавателя ${target.sourceInstructor.name} и хочу подобрать подходящую практику в «Мастерской».`
      );
    } else {
      lines.push(
        'Здравствуйте! Помогите, пожалуйста, подобрать подходящую практику и удобное время в центре «Мастерская».'
      );
    }
  }

  if (customNote.trim()) {
    lines.push(`Комментарий: ${customNote.trim()}`);
  }

  return lines.join('\n');
}
