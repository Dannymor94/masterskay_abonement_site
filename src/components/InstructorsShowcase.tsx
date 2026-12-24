import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Link2,
  Mail,
  Phone,
  Send,
} from 'lucide-react';
import {
  CORE_INSTRUCTORS,
  STUDIO_INFO,
  type CoreInstructor,
  type CoreInstructorId,
} from '../data/studioData';
import {
  buildInstructorShareUrl,
  formatInstructorCountLabel,
  formatOrdinal,
} from '../utils/studioLogic';
import { InstructorPortrait } from './InstructorPortrait';
import { MagneticButton } from './MagneticButton';

type DossierTab = 'about' | 'approach';

interface InstructorsShowcaseProps {
  instructors?: readonly CoreInstructor[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  isEvening: boolean;
  onBookInstructor: (instructor: CoreInstructor) => void;
  onShowInstructorSchedule: (instructorId: CoreInstructorId) => void;
  onOpenConsult?: () => void;
}

async function copyShareLink(url: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const input = document.createElement('input');
    input.value = url;
    input.setAttribute('readonly', '');
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(input);
    return ok;
  } catch {
    return false;
  }
}

export function InstructorsShowcase({
  instructors = CORE_INSTRUCTORS,
  activeIndex,
  onSelectIndex,
  isEvening,
  onBookInstructor,
  onShowInstructorSchedule,
  onOpenConsult,
}: InstructorsShowcaseProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<DossierTab>('about');
  const [bioExpanded, setBioExpanded] = useState(false);
  const [copiedCardId, setCopiedCardId] = useState<string | null>(null);

  const prevIndexRef = useRef<number>(activeIndex);
  const [direction, setDirection] = useState<1 | -1>(1);

  const totalInstructors = instructors.length;
  const safeIndex =
    totalInstructors > 0 && activeIndex >= 0 && activeIndex < totalInstructors
      ? activeIndex
      : 0;
  const activeInstructor = totalInstructors > 0 ? instructors[safeIndex] : undefined;

  useEffect(() => {
    if (safeIndex !== prevIndexRef.current) {
      setDirection(safeIndex > prevIndexRef.current ? 1 : -1);
      prevIndexRef.current = safeIndex;
    }
    setActiveTab('about');
    setBioExpanded(false);
    setCopiedCardId(null);
  }, [safeIndex]);

  // Graceful empty state when instructor list is temporarily empty
  if (!activeInstructor) {
    return (
      <section
        id="instructors"
        aria-label="Преподаватели единого абонемента"
        data-testid="instructors-empty-state"
        className="scroll-mt-28 border-b border-[var(--border-hairline)] py-10 md:scroll-mt-24 lg:py-14"
      >
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
          <div className="border border-[var(--border-hairline-strong)] bg-[var(--bg-elevated)]/70 p-6 sm:p-8">
            <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
              ПРЕПОДАВАТЕЛИ ЗАЛА
            </p>
            <h2 className="mt-2 font-editorial text-[30px] leading-tight font-light text-[var(--text-primary)] sm:text-[38px]">
              Состав преподавателей обновляется
            </h2>
            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
              Сейчас мы обновляем карточки мастеров. Актуальные слоты можно посмотреть в
              расписании ниже или уточнить напрямую у администратора в Telegram{' '}
              {STUDIO_INFO.telegramSalesHandle}.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {onOpenConsult ? (
                <button
                  type="button"
                  onClick={onOpenConsult}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-5 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#b24d28]"
                >
                  <Send size={13} aria-hidden="true" />
                  <span>Написать в Telegram</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </button>
              ) : (
                <a
                  href={STUDIO_INFO.telegramSalesUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-5 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#b24d28]"
                >
                  <Send size={13} aria-hidden="true" />
                  <span>Написать в Telegram</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              )}
              <a
                href="#schedule"
                className="inline-flex min-h-[44px] items-center rounded-full border border-[var(--border-hairline-strong)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-terracotta)]"
              >
                Открыть расписание
              </a>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const handleSelectWithDirection = (nextIndex: number) => {
    if (nextIndex === safeIndex) return;
    setDirection(nextIndex > safeIndex ? 1 : -1);
    onSelectIndex(nextIndex);
  };

  const handlePrev = () => {
    setDirection(-1);
    onSelectIndex((safeIndex - 1 + totalInstructors) % totalInstructors);
  };

  const handleNext = () => {
    setDirection(1);
    onSelectIndex((safeIndex + 1) % totalInstructors);
  };

  const handleCopyCardLink = async () => {
    if (typeof window === 'undefined') return;
    const shareUrl = buildInstructorShareUrl(
      window.location.origin,
      window.location.pathname,
      activeInstructor.id
    );
    const ok = await copyShareLink(shareUrl);
    if (ok) {
      setCopiedCardId(activeInstructor.id);
      window.setTimeout(() => {
        setCopiedCardId((current) =>
          current === activeInstructor.id ? null : current
        );
      }, 2600);
    }
  };

  const tabPanelId = `instructor-dossier-${activeInstructor.id}`;
  const slideOffset = direction * 18;

  return (
    <section
      id="instructors"
      aria-label="Преподаватели единого абонемента"
      className="scroll-mt-28 border-b border-[var(--border-hairline)] pt-4 pb-7 sm:py-9 md:scroll-mt-24 lg:py-12"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        {/* Mobile (< 768px): Clean Editorial Switcher (visible above the fold) */}
        {totalInstructors > 1 && (
          <div className="mb-3.5 border-b border-[var(--border-hairline)] pb-3 md:hidden">
            <div
              role="tablist"
              aria-label="Выбор преподавателя"
              data-testid="mobile-instructor-switcher"
              className="flex items-center gap-2 overflow-x-auto pb-0.5"
            >
              {instructors.map((instructor, idx) => {
                const isSelected = idx === safeIndex;
                return (
                  <button
                    key={instructor.id}
                    id={`mobile-tab-${instructor.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls={`instructor-dossier-${instructor.id}`}
                    onClick={() => handleSelectWithDirection(idx)}
                    className={`flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs leading-none transition-colors ${
                      isSelected
                        ? 'border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)] text-[#FFFFFF]'
                        : 'border-[var(--border-hairline-strong)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <span className="tabular-figures opacity-80">
                      {formatOrdinal(idx + 1)}
                    </span>
                    <span className={isSelected ? 'font-medium' : ''}>
                      {instructor.firstName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Desktop & Mobile Split Asymmetrical Monograph Grid */}
        <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-12 md:gap-8 lg:gap-11">
          {/* LEFT COLUMN (Desktop >= 768px): Dynamic Hairline Typographic Selector */}
          <aside className="hidden md:col-span-4 md:block lg:col-span-4">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3 text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
              <span>
                Единый абонемент · {formatInstructorCountLabel(totalInstructors)}
              </span>
              {totalInstructors > 1 && (
                <span className="tabular-figures text-[11px] tracking-[0.06em]">
                  ← / →
                </span>
              )}
            </div>

            <div
              role="tablist"
              aria-label="Список мастеров"
              className="divide-y divide-[var(--border-hairline)]"
            >
              {instructors.map((instructor, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={instructor.id}
                    id={`desktop-tab-${instructor.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-controls={`instructor-dossier-${instructor.id}`}
                    onClick={() => handleSelectWithDirection(idx)}
                    data-cursor="Досье"
                    data-testid={`instructor-selector-${instructor.id}`}
                    className={`group relative block w-full py-4 text-left transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-terracotta)] lg:py-5 ${
                      isActive ? 'pl-5' : 'pl-0 hover:pl-3'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute top-3.5 bottom-3.5 left-0 w-[2px] transition-all duration-300 ${
                        isActive
                          ? 'bg-[var(--accent-terracotta)] opacity-100 dark:bg-[var(--accent-amber)]'
                          : 'bg-[var(--border-hairline-strong)] opacity-0 group-hover:opacity-60'
                      }`}
                    />

                    <div className="flex items-baseline gap-3.5">
                      <span
                        className={`tabular-figures text-xs tracking-[0.14em] transition-colors ${
                          isActive
                            ? 'font-medium text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]'
                            : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {formatOrdinal(idx + 1)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <span
                          className={`block font-editorial text-[27px] leading-[1.02] transition-colors lg:text-[32px] ${
                            isActive
                              ? 'font-normal italic text-[var(--text-primary)]'
                              : 'font-light text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {instructor.name}
                        </span>
                        <span
                          className={`mt-1 block text-xs leading-snug transition-colors ${
                            isActive
                              ? 'text-[var(--text-secondary)]'
                              : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {instructor.specialtyLine}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Quiet keyboard / sequential navigation controls */}
            {totalInstructors > 1 && (
              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-hairline)] pt-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Предыдущий преподаватель"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-hairline-strong)] text-sm text-[var(--text-primary)] transition-colors hover:border-[var(--accent-terracotta)] hover:text-[var(--accent-terracotta)]"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Следующий преподаватель"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-hairline-strong)] text-sm text-[var(--text-primary)] transition-colors hover:border-[var(--accent-terracotta)] hover:text-[var(--accent-terracotta)]"
                  >
                    →
                  </button>
                </div>
                <span className="text-[11px] text-[var(--text-muted)]">
                  Входят в единый абонемент
                </span>
              </div>
            )}
          </aside>

          {/* RIGHT / MAIN STAGE: Mobile-First Header+CTA Above Portrait + Editorial Dossier */}
          <div className="md:col-span-8 lg:col-span-8">
            {/* Mobile & Tablet (< lg) Compact Header + Primary CTA ABOVE portrait so no scrolling past photo */}
            <div
              data-testid="mobile-instructor-header"
              className="mb-4 lg:hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] uppercase tracking-[0.12em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                  <span className="tabular-figures font-medium">
                    {formatOrdinal(safeIndex + 1)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeInstructor.specialtyLine}</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCardLink}
                  aria-label={`Скопировать ссылку на визитку: ${activeInstructor.name}`}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[var(--border-hairline-strong)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-terracotta)]"
                >
                  {copiedCardId === activeInstructor.id ? (
                    <>
                      <Check size={11} aria-hidden="true" />
                      <span>Скопировано</span>
                    </>
                  ) : (
                    <>
                      <Link2 size={11} aria-hidden="true" />
                      <span>Визитка</span>
                    </>
                  )}
                </button>
              </div>

              <h2 className="mt-1.5 font-editorial text-[32px] leading-[1] font-light tracking-[-0.02em] text-[var(--text-primary)] sm:text-[38px]">
                {activeInstructor.name}
              </h2>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onBookInstructor(activeInstructor)}
                  data-testid={`mobile-book-${activeInstructor.id}`}
                  aria-label={`Записаться в Telegram к мастеру: ${activeInstructor.name}`}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-4 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#b24d28]"
                >
                  <Send size={13} aria-hidden="true" />
                  <span>Записаться в Telegram</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onShowInstructorSchedule(activeInstructor.id)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--border-hairline-strong)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-terracotta)]"
                >
                  <CalendarDays size={13} aria-hidden="true" />
                  <span>Занятия мастера</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-8">
              {/* Portrait Column */}
              <div className="lg:col-span-5">
                <InstructorPortrait
                  instructor={activeInstructor}
                  index={safeIndex}
                  totalCount={totalInstructors}
                  isEvening={isEvening}
                  direction={direction}
                />
              </div>

              {/* Dossier Text Column */}
              <div className="lg:col-span-7">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.article
                    key={activeInstructor.id}
                    id={tabPanelId}
                    role="tabpanel"
                    aria-labelledby={
                      totalInstructors > 1
                        ? `desktop-tab-${activeInstructor.id} mobile-tab-${activeInstructor.id}`
                        : undefined
                    }
                    data-testid="active-instructor-card"
                    data-instructor-id={activeInstructor.id}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, x: slideOffset }
                    }
                    animate={{ opacity: 1, x: 0 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, x: -slideOffset * 0.65 }
                    }
                    transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                    aria-live="polite"
                    className="flex flex-col"
                  >
                    {/* Desktop (>= lg) Header line + Name + Actions */}
                    <div className="hidden lg:block">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] uppercase tracking-[0.14em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                          <span className="tabular-figures font-medium">
                            {formatOrdinal(safeIndex + 1)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{activeInstructor.specialtyLine}</span>
                        </div>

                        <button
                          type="button"
                          onClick={handleCopyCardLink}
                          data-testid={`copy-card-link-${activeInstructor.id}`}
                          aria-label={`Скопировать ссылку на визитку: ${activeInstructor.name}`}
                          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-[var(--border-hairline-strong)] px-3 py-1 text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-terracotta)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-terracotta)]"
                        >
                          {copiedCardId === activeInstructor.id ? (
                            <>
                              <Check size={12} aria-hidden="true" />
                              <span>Ссылка скопирована</span>
                            </>
                          ) : (
                            <>
                              <Link2 size={12} aria-hidden="true" />
                              <span>Ссылка на визитку</span>
                            </>
                          )}
                        </button>
                      </div>

                      <h2
                        data-testid="active-instructor-name"
                        className="mt-2 font-editorial text-[42px] leading-[0.98] font-light tracking-[-0.02em] text-[var(--text-primary)]"
                      >
                        {activeInstructor.name}
                      </h2>
                    </div>

                    {/* Pull-Quote */}
                    <blockquote className="border-l-2 border-[var(--accent-terracotta)] pl-4 lg:mt-3.5 dark:border-[var(--accent-amber)]">
                      <p className="font-editorial text-[19px] leading-[1.28] italic text-[var(--text-primary)] sm:text-[21px]">
                        {activeInstructor.quote}
                      </p>
                      {activeInstructor.quoteSource && (
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          — {activeInstructor.quoteSource}
                        </p>
                      )}
                    </blockquote>

                    {/* Desktop (>= lg) Primary & Secondary Actions */}
                    <div className="mt-4 hidden flex-wrap items-center gap-2.5 lg:flex">
                      <MagneticButton
                        variant="primary"
                        onClick={() => onBookInstructor(activeInstructor)}
                        cursorLabel="Telegram"
                        className="px-5 py-2.5 text-[13px]"
                        ariaLabel={`Записаться в Telegram к мастеру: ${activeInstructor.name}`}
                      >
                        <Send size={14} aria-hidden="true" />
                        <span>Записаться в Telegram</span>
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </MagneticButton>

                      <button
                        type="button"
                        onClick={() => onShowInstructorSchedule(activeInstructor.id)}
                        data-testid={`show-schedule-${activeInstructor.id}`}
                        data-cursor="Слоты"
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--border-hairline-strong)] px-4 py-2 text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-terracotta)] hover:text-[var(--accent-terracotta)] dark:hover:border-[var(--accent-amber)] dark:hover:text-[var(--accent-amber)]"
                      >
                        <CalendarDays size={14} aria-hidden="true" />
                        <span>Занятия мастера</span>
                        <ArrowDownRight size={14} aria-hidden="true" />
                      </button>
                    </div>

                    {/* Structured Dossier Tabs: «О мастере» / «Подход и слоты» */}
                    <div className="mt-4">
                      <div
                        role="tablist"
                        aria-label="Разделы досье преподавателя"
                        className="flex items-center gap-6 border-b border-[var(--border-hairline)]"
                      >
                        <button
                          id={`dossier-tab-about-${activeInstructor.id}`}
                          type="button"
                          role="tab"
                          aria-selected={activeTab === 'about'}
                          aria-controls={`dossier-panel-${activeInstructor.id}`}
                          onClick={() => setActiveTab('about')}
                          className={`relative pb-2 text-xs uppercase tracking-[0.12em] transition-colors ${
                            activeTab === 'about'
                              ? 'font-medium text-[var(--text-primary)]'
                              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          О мастере
                          {activeTab === 'about' && (
                            <span className="absolute right-0 bottom-0 left-0 h-[1.5px] bg-[var(--accent-terracotta)] dark:bg-[var(--accent-amber)]" />
                          )}
                        </button>
                        <button
                          id={`dossier-tab-approach-${activeInstructor.id}`}
                          type="button"
                          role="tab"
                          aria-selected={activeTab === 'approach'}
                          aria-controls={`dossier-panel-${activeInstructor.id}`}
                          onClick={() => setActiveTab('approach')}
                          className={`relative pb-2 text-xs uppercase tracking-[0.12em] transition-colors ${
                            activeTab === 'approach'
                              ? 'font-medium text-[var(--text-primary)]'
                              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          Подход и слоты
                          {activeTab === 'approach' && (
                            <span className="absolute right-0 bottom-0 left-0 h-[1.5px] bg-[var(--accent-terracotta)] dark:bg-[var(--accent-amber)]" />
                          )}
                        </button>
                      </div>

                      <div
                        id={`dossier-panel-${activeInstructor.id}`}
                        role="tabpanel"
                        aria-labelledby={
                          activeTab === 'about'
                            ? `dossier-tab-about-${activeInstructor.id}`
                            : `dossier-tab-approach-${activeInstructor.id}`
                        }
                        className="pt-3.5"
                      >
                        {activeTab === 'about' ? (
                          <div className="space-y-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                            <p className={bioExpanded ? '' : 'line-clamp-3'}>
                              {activeInstructor.bio}
                            </p>
                            <button
                              type="button"
                              onClick={() => setBioExpanded((prev) => !prev)}
                              aria-expanded={bioExpanded}
                              data-testid="toggle-bio-expand"
                              className="inline-flex min-h-[32px] items-center gap-1 text-xs font-medium text-[var(--accent-terracotta)] transition-opacity hover:opacity-80 dark:text-[var(--accent-amber)]"
                            >
                              <span>{bioExpanded ? 'Свернуть биографию' : 'Читать полностью'}</span>
                              {bioExpanded ? (
                                <ChevronUp size={13} aria-hidden="true" />
                              ) : (
                                <ChevronDown size={13} aria-hidden="true" />
                              )}
                            </button>
                            <p className="border-t border-[var(--border-hairline)] pt-2.5 text-xs leading-relaxed text-[var(--text-muted)]">
                              {activeInstructor.credentials}
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                            {activeInstructor.approach && (
                              <div>
                                <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                                  Подход к практике
                                </p>
                                <p className="mt-1">{activeInstructor.approach}</p>
                              </div>
                            )}

                            <div className="border-l-2 border-[var(--accent-terracotta)]/70 bg-[var(--bg-secondary)]/55 px-4 py-2.5 dark:border-[var(--accent-amber)]/70">
                              <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                                Групповые классы по абонементу
                              </p>
                              <p className="mt-1 text-sm text-[var(--text-primary)]">
                                {activeInstructor.passSlotsSummary}
                              </p>
                            </div>

                            {activeInstructor.extraNote && (
                              <div className="border-t border-[var(--border-hairline)] pt-2.5 text-xs leading-relaxed text-[var(--text-muted)]">
                                <span className="font-medium text-[var(--text-secondary)]">
                                  Также:{' '}
                                </span>
                                {activeInstructor.extraNote}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Informational Personal Master Links (clearly separated from studio sales channel) */}
                    {activeInstructor.links.length > 0 && (
                      <div className="mt-3.5 border-t border-[var(--border-hairline)] pt-3">
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Личные контакты преподавателя (информационные; запись в зал — через{' '}
                          <a
                            href={STUDIO_INFO.telegramSalesUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline decoration-[var(--border-hairline-strong)] underline-offset-2 transition-colors hover:text-[var(--accent-terracotta)] dark:hover:text-[var(--accent-amber)]"
                          >
                            {STUDIO_INFO.telegramSalesHandle}
                          </a>
                          ):
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--text-secondary)]">
                          {activeInstructor.links.map((link) => (
                            <a
                              key={link.href}
                              href={link.href}
                              target={
                                link.kind === 'external' || link.kind === 'telegram'
                                  ? '_blank'
                                  : undefined
                              }
                              rel={
                                link.kind === 'external' || link.kind === 'telegram'
                                  ? 'noopener noreferrer'
                                  : undefined
                              }
                              className="inline-flex items-center gap-1.5 transition-colors hover:text-[var(--accent-terracotta)] dark:hover:text-[var(--accent-amber)]"
                            >
                              {link.kind === 'phone' && <Phone size={13} aria-hidden="true" />}
                              {link.kind === 'email' && <Mail size={13} aria-hidden="true" />}
                              {link.kind === 'telegram' && <Send size={13} aria-hidden="true" />}
                              <span>{link.label}</span>
                              {(link.kind === 'external' || link.kind === 'telegram') && (
                                <ArrowUpRight size={13} aria-hidden="true" />
                              )}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.article>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
