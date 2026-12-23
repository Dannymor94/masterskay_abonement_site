import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Check,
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
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  isEvening: boolean;
  onBookInstructor: (instructor: CoreInstructor) => void;
  onShowInstructorSchedule: (instructorId: CoreInstructorId) => void;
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
  activeIndex,
  onSelectIndex,
  isEvening,
  onBookInstructor,
  onShowInstructorSchedule,
}: InstructorsShowcaseProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<DossierTab>('about');
  const [copiedCardId, setCopiedCardId] = useState<string | null>(null);

  const safeIndex =
    activeIndex >= 0 && activeIndex < CORE_INSTRUCTORS.length ? activeIndex : 0;
  const activeInstructor = CORE_INSTRUCTORS[safeIndex] ?? CORE_INSTRUCTORS[0];
  const totalInstructors = CORE_INSTRUCTORS.length;

  useEffect(() => {
    setActiveTab('about');
    setCopiedCardId(null);
  }, [safeIndex]);

  const handlePrev = () => {
    onSelectIndex((safeIndex - 1 + totalInstructors) % totalInstructors);
  };

  const handleNext = () => {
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

  return (
    <section
      id="instructors"
      aria-label="Преподаватели единого абонемента"
      className="scroll-mt-28 border-b border-[var(--border-hairline)] pt-4 pb-8 sm:py-10 md:scroll-mt-24 lg:py-14"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        {/* Mobile (< 768px): Clean Editorial Switcher (visible above the fold) */}
        <div className="mb-4 border-b border-[var(--border-hairline)] pb-3 md:hidden">
          <div
            role="tablist"
            aria-label="Выбор преподавателя"
            data-testid="mobile-instructor-switcher"
            className="flex items-center gap-2 overflow-x-auto pb-0.5"
          >
            {CORE_INSTRUCTORS.map((instructor, idx) => {
              const isSelected = idx === safeIndex;
              return (
                <button
                  key={instructor.id}
                  id={`mobile-tab-${instructor.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`instructor-dossier-${instructor.id}`}
                  onClick={() => onSelectIndex(idx)}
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

        {/* Desktop & Mobile Split Asymmetrical Monograph Grid */}
        <div className="grid grid-cols-1 items-start gap-7 md:grid-cols-12 md:gap-9 lg:gap-12">
          {/* LEFT COLUMN (Desktop >= 768px): Dynamic Hairline Typographic Selector */}
          <aside className="hidden md:col-span-4 md:block lg:col-span-4">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3 text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
              <span>
                Единый абонемент · {formatInstructorCountLabel(totalInstructors)}
              </span>
              <span className="tabular-figures text-[11px] tracking-[0.06em]">
                ← / →
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Список мастеров"
              className="divide-y divide-[var(--border-hairline)]"
            >
              {CORE_INSTRUCTORS.map((instructor, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={instructor.id}
                    id={`desktop-tab-${instructor.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-controls={`instructor-dossier-${instructor.id}`}
                    onClick={() => onSelectIndex(idx)}
                    data-cursor="Досье"
                    data-testid={`instructor-selector-${instructor.id}`}
                    className={`group relative block w-full py-5 text-left transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-terracotta)] ${
                      isActive ? 'pl-5' : 'pl-0 hover:pl-3'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute top-4 bottom-4 left-0 w-[2px] transition-all duration-300 ${
                        isActive
                          ? 'bg-[var(--accent-terracotta)] opacity-100 dark:bg-[var(--accent-amber)]'
                          : 'bg-[var(--border-hairline-strong)] opacity-0 group-hover:opacity-60'
                      }`}
                    />

                    <div className="flex items-baseline gap-4">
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
                          className={`block font-editorial text-[29px] leading-[1.02] transition-colors lg:text-[33px] ${
                            isActive
                              ? 'font-normal italic text-[var(--text-primary)]'
                              : 'font-light text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {instructor.name}
                        </span>
                        <span
                          className={`mt-1.5 block text-xs leading-snug transition-colors ${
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
            <div className="mt-5 flex items-center justify-between border-t border-[var(--border-hairline)] pt-4">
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
                Классы с терракотовой меткой
              </span>
            </div>
          </aside>

          {/* RIGHT / MAIN STAGE: Editorial Portrait + Structured Personal Card */}
          <div className="md:col-span-8 lg:col-span-8">
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-9">
              {/* Portrait Column */}
              <div className="lg:col-span-5">
                <InstructorPortrait
                  instructor={activeInstructor}
                  index={safeIndex}
                  totalCount={totalInstructors}
                  isEvening={isEvening}
                />
              </div>

              {/* Dossier Text Column */}
              <div className="lg:col-span-7">
                <AnimatePresence mode="wait">
                  <motion.article
                    key={activeInstructor.id}
                    id={tabPanelId}
                    role="tabpanel"
                    aria-labelledby={`desktop-tab-${activeInstructor.id} mobile-tab-${activeInstructor.id}`}
                    data-testid="active-instructor-card"
                    data-instructor-id={activeInstructor.id}
                    initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                    aria-live="polite"
                    className="flex flex-col"
                  >
                    {/* Header line: Dynamic ordinal + specialty + copy personal card URL */}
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

                    {/* Instructor Name */}
                    <h2
                      data-testid="active-instructor-name"
                      className="mt-2 font-editorial text-[34px] leading-[0.98] font-light tracking-[-0.02em] text-[var(--text-primary)] sm:text-[44px]"
                    >
                      {activeInstructor.name}
                    </h2>

                    {/* Pull-Quote */}
                    <blockquote className="mt-4 border-l-2 border-[var(--accent-terracotta)] pl-4 dark:border-[var(--accent-amber)]">
                      <p className="font-editorial text-[20px] leading-[1.28] italic text-[var(--text-primary)] sm:text-[22px]">
                        {activeInstructor.quote}
                      </p>
                      {activeInstructor.quoteSource && (
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          — {activeInstructor.quoteSource}
                        </p>
                      )}
                    </blockquote>

                    {/* Primary & Secondary Actions placed closer to top on mobile */}
                    <div className="mt-5 flex flex-wrap items-center gap-2.5">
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
                    <div className="mt-5">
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
                          className={`relative pb-2.5 text-xs uppercase tracking-[0.12em] transition-colors ${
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
                          className={`relative pb-2.5 text-xs uppercase tracking-[0.12em] transition-colors ${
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
                        className="min-h-[150px] pt-4"
                      >
                        {activeTab === 'about' ? (
                          <div className="space-y-3 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-[15px]">
                            <p>{activeInstructor.bio}</p>
                            <p className="border-t border-[var(--border-hairline)] pt-3 text-xs leading-relaxed text-[var(--text-muted)]">
                              {activeInstructor.credentials}
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-3.5 text-sm leading-relaxed text-[var(--text-secondary)]">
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
                      <div className="mt-4 border-t border-[var(--border-hairline)] pt-3.5">
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Личные контакты преподавателя (для знакомства; запись в зал — через{' '}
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
                        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--text-secondary)]">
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
