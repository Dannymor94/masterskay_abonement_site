import { useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import {
  CORE_INSTRUCTORS,
  formatRub,
  PRICING,
  SCHEDULE_DAYS,
  STUDIO_INFO,
  WEEKLY_SCHEDULE,
  type DayKey,
  type ScheduleSlot,
} from '../data/studioData';
import {
  DEFAULT_SCHEDULE_FILTERS,
  filterScheduleSlots,
  getExternalInstructorNames,
  getUpcomingDayGroups,
  isDefaultScheduleFilters,
  selectInstructorFilter,
  type DaySlotGroup,
  type ScheduleFilterState,
} from '../utils/studioLogic';

const CORE_INSTRUCTOR_IDS = CORE_INSTRUCTORS.map((inst) => inst.id);
const EXTERNAL_INSTRUCTOR_NAMES = getExternalInstructorNames(WEEKLY_SCHEDULE);

interface ScheduleSectionProps {
  filters: ScheduleFilterState;
  onChangeFilters: (next: ScheduleFilterState) => void;
  onSelectSlot: (slot: ScheduleSlot) => void;
}

export function ScheduleSection({
  filters,
  onChangeFilters,
  onSelectSlot,
}: ScheduleSectionProps) {
  const [showFullWeek, setShowFullWeek] = useState(false);

  const filteredSlots = filterScheduleSlots(WEEKLY_SCHEDULE, filters);
  const hasCustomFilters = !isDefaultScheduleFilters(filters);

  // Group filtered slots by day in exact chronological order
  const groupedDays: DaySlotGroup[] = SCHEDULE_DAYS.filter(
    (d): d is { key: DayKey; label: string } => d.key !== 'all'
  )
    .map((dayMeta) => ({
      ...dayMeta,
      slots: filteredSlots.filter((s) => s.dayKey === dayMeta.key),
    }))
    .filter((group) => group.slots.length > 0);

  // Compact upcoming mode: when viewing all days without custom filter, show nearest 2 upcoming days first
  const canCollapseToUpcoming = !hasCustomFilters && groupedDays.length > 2;
  const upcomingDays = canCollapseToUpcoming
    ? getUpcomingDayGroups(groupedDays, 2)
    : groupedDays;
  const visibleDays =
    canCollapseToUpcoming && !showFullWeek ? upcomingDays : groupedDays;

  const handleReset = () => {
    onChangeFilters(DEFAULT_SCHEDULE_FILTERS);
    setShowFullWeek(false);
  };

  return (
    <section
      id="schedule"
      aria-labelledby="schedule-heading"
      className="scroll-mt-28 border-b border-[var(--border-hairline)] py-8 sm:py-11 md:scroll-mt-24 lg:py-14"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        {/* Section Header + Clear Separated Legend */}
        <div className="grid grid-cols-1 items-end gap-4 border-b border-[var(--border-hairline)] pb-5 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-6">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
              РАСПИСАНИЕ ЗАЛА · {STUDIO_INFO.schedulePeriod}
            </p>
            <h2
              id="schedule-heading"
              className="mt-2 font-editorial text-[34px] leading-[0.98] font-light tracking-[-0.02em] text-[var(--text-primary)] sm:text-[46px]"
            >
              Ритм{' '}
              <em className="font-light italic text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                недели
              </em>
            </h2>
          </div>

          <div className="flex flex-col gap-2 text-xs sm:flex-row sm:flex-wrap sm:items-center sm:gap-6 lg:col-span-6 lg:justify-end">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="h-4 w-[3px] shrink-0 bg-[var(--accent-terracotta)]"
              />
              <span className="text-[var(--text-primary)]">
                Входит в абонемент (разово — {formatRub(PRICING.singleClass)})
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="h-4 w-[3px] shrink-0 bg-[var(--border-hairline-strong)]"
              />
              <span className="text-[var(--text-muted)]">
                Отдельная запись вне абонемента
              </span>
            </div>
          </div>
        </div>

        {/* Filter Bar: Days + Master Selector + Pass-Only Toggle */}
        <div className="space-y-3.5 border-b border-[var(--border-hairline)] py-4">
          <div
            role="group"
            aria-label="Фильтр по дням недели"
            className="-mx-5 flex items-center gap-1.5 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:gap-2 sm:px-0 sm:pb-0"
          >
            {SCHEDULE_DAYS.map((day) => {
              const isSelected = filters.dayKey === day.key;
              const isAll = day.key === 'all';
              return (
                <button
                  key={day.key}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onChangeFilters({ ...filters, dayKey: day.key })}
                  data-testid={`schedule-day-${day.key}`}
                  className={`inline-flex h-10 shrink-0 items-center justify-center rounded-full border text-xs font-medium leading-none transition-colors ${
                    isAll ? 'px-4' : 'w-10 px-0'
                  } ${
                    isSelected
                      ? 'border-[var(--surface-inverted)] bg-[var(--surface-inverted)] text-[var(--ink-inverted)]'
                      : 'border-[var(--border-hairline-strong)] bg-transparent text-[var(--text-secondary)] hover:border-[var(--accent-terracotta)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>{day.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <label className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                <span className="whitespace-nowrap">Преподаватель:</span>
                <select
                  value={filters.instructorId}
                  onChange={(e) =>
                    onChangeFilters(
                      selectInstructorFilter(filters, e.target.value, CORE_INSTRUCTOR_IDS)
                    )
                  }
                  data-testid="schedule-instructor-select"
                  className="min-h-[40px] border border-[var(--border-hairline-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-terracotta)] focus:outline-none"
                >
                  <option value="all">Все преподаватели</option>
                  {CORE_INSTRUCTORS.length > 0 && (
                    <optgroup label="Единый абонемент">
                      {CORE_INSTRUCTORS.map((inst) => (
                        <option key={inst.id} value={inst.id}>
                          {inst.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="Отдельная запись">
                    {EXTERNAL_INSTRUCTOR_NAMES.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </label>

              {/* Toggle: Только по абонементу */}
              <button
                type="button"
                role="switch"
                aria-checked={filters.passOnly}
                onClick={() =>
                  onChangeFilters({ ...filters, passOnly: !filters.passOnly })
                }
                data-testid="schedule-pass-only-toggle"
                className={`inline-flex min-h-[40px] items-center gap-2.5 rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
                  filters.passOnly
                    ? 'border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)]/12 text-[var(--text-primary)]'
                    : 'border-[var(--border-hairline-strong)] bg-transparent text-[var(--text-secondary)] hover:border-[var(--accent-terracotta)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
                    filters.passOnly
                      ? 'bg-[var(--accent-terracotta)]'
                      : 'bg-[var(--border-hairline-strong)]'
                  }`}
                >
                  <span
                    className={`h-3 w-3 rounded-full bg-[#F4EFE6] transition-transform ${
                      filters.passOnly ? 'translate-x-3' : 'translate-x-0'
                    }`}
                  />
                </span>
                <span>Только по абонементу</span>
              </button>
            </div>

            {/* Count & Mode / Reset */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
              <span
                className="tabular-figures"
                data-testid="schedule-count"
                aria-live="polite"
              >
                {canCollapseToUpcoming && !showFullWeek
                  ? `Ближайшие дни · всего слотов: ${filteredSlots.length}`
                  : `Найдено слотов: ${filteredSlots.length}`}
              </span>
              {hasCustomFilters && (
                <button
                  type="button"
                  onClick={handleReset}
                  data-testid="schedule-reset-filters"
                  className="inline-flex items-center gap-1 text-[var(--accent-terracotta)] transition-opacity hover:opacity-80 dark:text-[var(--accent-amber)]"
                >
                  <RotateCcw size={12} aria-hidden="true" />
                  <span>Сбросить</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Timetable Listing */}
        {visibleDays.length === 0 ? (
          <div className="border-b border-[var(--border-hairline)] py-12 text-center">
            <p className="font-editorial text-2xl font-light text-[var(--text-primary)]">
              По выбранным фильтрам занятий в этот день нет
            </p>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Попробуйте выбрать «Все дни» или снять ограничение по мастеру.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[var(--border-hairline-strong)] px-5 py-2 text-xs uppercase tracking-[0.1em] text-[var(--text-primary)] transition-colors hover:border-[var(--accent-terracotta)]"
            >
              Показать всё расписание
            </button>
          </div>
        ) : (
          <>
            <div className="divide-y divide-[var(--border-hairline-strong)]">
              {visibleDays.map((dayGroup) => (
                <div
                  key={dayGroup.key}
                  className="grid grid-cols-1 gap-3 py-4 lg:grid-cols-12 lg:gap-8 lg:py-5"
                >
                  {/* Sticky Day Column on Desktop */}
                  <div className="lg:col-span-3">
                    <div className="flex items-baseline justify-between lg:sticky lg:top-24 lg:block">
                      <div className="flex items-baseline gap-2.5">
                        <h3 className="font-editorial text-[26px] leading-none font-light text-[var(--text-primary)] sm:text-[30px]">
                          {dayGroup.slots[0]?.dayName}
                        </h3>
                        {dayGroup.isToday && (
                          <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                            Сегодня
                          </span>
                        )}
                        {!dayGroup.isToday && dayGroup.isTomorrow && (
                          <span className="text-[11px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
                            Завтра
                          </span>
                        )}
                      </div>
                      <p className="tabular-figures mt-1 text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
                        {dayGroup.slots.length}{' '}
                        {dayGroup.slots.length === 1
                          ? 'занятие'
                          : dayGroup.slots.length < 5
                            ? 'занятия'
                            : 'занятий'}
                      </p>
                    </div>
                  </div>

                  {/* Hairline Slot Rows */}
                  <div className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)] lg:col-span-9 lg:border-t-0">
                    {dayGroup.slots.map((slot) => (
                      <div
                        key={slot.id}
                        data-testid={`schedule-slot-${slot.id}`}
                        data-pass={slot.pass ? 'true' : 'false'}
                        className={`group relative flex flex-col justify-between gap-2.5 py-3.5 pl-4 transition-colors sm:flex-row sm:items-center sm:gap-6 sm:pl-5 ${
                          slot.pass
                            ? 'bg-[var(--bg-secondary)]/35 hover:bg-[var(--bg-secondary)]/70'
                            : 'hover:bg-[var(--bg-secondary)]/25'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute top-2 bottom-2 left-0 w-[3px] ${
                            slot.pass
                              ? 'bg-[var(--accent-terracotta)]'
                              : 'bg-[var(--border-hairline)]'
                          }`}
                        />

                        <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-6">
                          <span className="tabular-figures w-28 shrink-0 text-sm font-medium text-[var(--text-primary)]">
                            {slot.timeRange}
                          </span>

                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-[15px] leading-snug sm:text-base ${
                                slot.pass
                                  ? 'font-medium text-[var(--text-primary)]'
                                  : 'font-normal text-[var(--text-secondary)]'
                              }`}
                            >
                              {slot.title}
                            </p>
                            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                              {slot.instructorName}
                            </p>
                          </div>
                        </div>

                        {/* Clearly Separated Pass Membership vs Single-Class Price */}
                        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 sm:flex-col sm:items-end sm:gap-1.5">
                          {slot.pass ? (
                            <>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:justify-end">
                                <span className="font-medium tracking-[0.03em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                                  Входит в абонемент
                                </span>
                                <span aria-hidden="true" className="text-[var(--text-muted)]">
                                  ·
                                </span>
                                <span className="tabular-figures text-[var(--text-muted)]">
                                  Разовое занятие — {formatRub(PRICING.singleClass)}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => onSelectSlot(slot)}
                                data-cursor="Telegram"
                                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--accent-terracotta)] px-3.5 py-1 text-xs font-medium text-[var(--accent-terracotta)] transition-colors hover:bg-[var(--accent-terracotta)] hover:text-[#F4EFE6] dark:border-[var(--accent-amber)] dark:text-[var(--accent-amber)] dark:hover:bg-[var(--accent-amber)] dark:hover:text-[#13100E]"
                              >
                                <span>Записаться в Telegram</span>
                                <ArrowUpRight size={13} aria-hidden="true" />
                              </button>
                            </>
                          ) : (
                            <>
                              <span className="text-[11px] text-[var(--text-muted)]">
                                Отдельная запись вне абонемента
                              </span>
                              <button
                                type="button"
                                onClick={() => onSelectSlot(slot)}
                                className="text-xs text-[var(--text-secondary)] underline decoration-[var(--border-hairline-strong)] underline-offset-4 transition-colors hover:text-[var(--text-primary)]"
                              >
                                Уточнить в Telegram
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* 1-Tap Expand / Collapse Full Week Button */}
            {canCollapseToUpcoming && (
              <div className="mt-5 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowFullWeek((prev) => !prev)}
                  aria-expanded={showFullWeek}
                  data-testid="schedule-toggle-full-week"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-hairline-strong)] bg-[var(--bg-elevated)]/70 px-5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-terracotta)] hover:text-[var(--accent-terracotta)] dark:hover:border-[var(--accent-amber)] dark:hover:text-[var(--accent-amber)]"
                >
                  {showFullWeek ? (
                    <>
                      <span>Свернуть до ближайших дней</span>
                      <ChevronUp size={14} aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      <span>
                        Показать всю неделю ({filteredSlots.length} занятий)
                      </span>
                      <ChevronDown size={14} aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
