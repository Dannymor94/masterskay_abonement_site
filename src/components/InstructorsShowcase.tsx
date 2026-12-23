import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, CalendarDays, Mail, Phone, Send } from 'lucide-react';
import {
  CORE_INSTRUCTORS,
  type CoreInstructor,
  type CoreInstructorId,
} from '../data/studioData';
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

export function InstructorsShowcase({
  activeIndex,
  onSelectIndex,
  isEvening,
  onBookInstructor,
  onShowInstructorSchedule,
}: InstructorsShowcaseProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<DossierTab>('about');

  const activeInstructor = CORE_INSTRUCTORS[activeIndex] ?? CORE_INSTRUCTORS[0];

  // Reset dossier sub-tab cleanly when switching instructors
  useEffect(() => {
    setActiveTab('about');
  }, [activeIndex]);

  const handlePrev = () => {
    onSelectIndex((activeIndex - 1 + CORE_INSTRUCTORS.length) % CORE_INSTRUCTORS.length);
  };

  const handleNext = () => {
    onSelectIndex((activeIndex + 1) % CORE_INSTRUCTORS.length);
  };

  return (
    <section
      id="instructors"
      aria-label="Преподаватели единого абонемента"
      className="scroll-mt-28 border-b border-[var(--border-hairline)] pt-5 pb-9 sm:py-12 md:scroll-mt-24 lg:py-16"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        {/* Mobile (< 768px): Clean Editorial Switcher (visible above the fold) */}
        <div className="mb-5 border-b border-[var(--border-hairline)] pb-3.5 md:hidden">
          <div
            role="tablist"
            aria-label="Выбор преподавателя"
            data-testid="mobile-instructor-switcher"
            className="flex items-center gap-2 overflow-x-auto pb-0.5"
          >
            {CORE_INSTRUCTORS.map((instructor, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={instructor.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectIndex(idx)}
                  className={`flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs leading-none transition-colors ${
                    isSelected
                      ? 'border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)] text-[#FFFFFF]'
                      : 'border-[var(--border-hairline-strong)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span className="tabular-figures opacity-80">{instructor.number}</span>
                  <span className={isSelected ? 'font-medium' : ''}>{instructor.firstName}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop & Mobile Split Asymmetrical Monograph Grid */}
        <div className="grid grid-cols-1 items-start gap-10 md:grid-cols-12 lg:gap-12">
          {/* LEFT COLUMN (Desktop >= 768px): Hairline 01–03 Typographic Selector */}
          <aside className="hidden md:col-span-4 md:block lg:col-span-4">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3 text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
              <span>Единый абонемент · 03</span>
              <span className="tabular-figures text-[11px] tracking-[0.06em]">← / →</span>
            </div>

            <div role="tablist" aria-label="Список мастеров" className="divide-y divide-[var(--border-hairline)]">
              {CORE_INSTRUCTORS.map((instructor, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={instructor.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onSelectIndex(idx)}
                    data-cursor="Досье"
                    data-testid={`instructor-selector-${instructor.id}`}
                    className={`group relative block w-full py-6 text-left transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-terracotta)] ${
                      isActive ? 'pl-5' : 'pl-0 hover:pl-3'
                    }`}
                  >
                    {/* Terracotta active hairline marker */}
                    <span
                      aria-hidden="true"
                      className={`absolute top-5 bottom-5 left-0 w-[2px] transition-all duration-300 ${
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
                        {instructor.number}
                      </span>
                      <div className="min-w-0 flex-1">
                        <span
                          className={`block font-editorial text-[30px] leading-[1.02] transition-colors lg:text-[34px] ${
                            isActive
                              ? 'font-normal italic text-[var(--text-primary)]'
                              : 'font-light text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {instructor.name}
                        </span>
                        <span
                          className={`mt-2 block text-xs leading-snug transition-colors ${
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
            <div className="mt-6 flex items-center justify-between border-t border-[var(--border-hairline)] pt-4">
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

          {/* RIGHT / MAIN STAGE: Editorial Portrait + Structured Dossier */}
          <div className="md:col-span-8 lg:col-span-8">
            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
              {/* Portrait Column */}
              <div className="lg:col-span-5">
                <InstructorPortrait
                  instructor={activeInstructor}
                  totalCount={CORE_INSTRUCTORS.length}
                  isEvening={isEvening}
                />
              </div>

              {/* Dossier Text Column */}
              <div className="lg:col-span-7">
                <AnimatePresence mode="wait">
                  <motion.article
                    key={activeInstructor.id}
                    initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    aria-live="polite"
                    className="flex flex-col"
                  >
                    {/* Header line: Number + Experience */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-[0.14em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                      <span className="tabular-figures font-medium">{activeInstructor.number}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeInstructor.specialtyLine}</span>
                    </div>

                    {/* Instructor Name */}
                    <h2 className="mt-2.5 font-editorial text-[38px] leading-[0.98] font-light tracking-[-0.02em] text-[var(--text-primary)] sm:text-[46px]">
                      {activeInstructor.name}
                    </h2>

                    {/* Pull-Quote */}
                    <blockquote className="mt-5 border-l-2 border-[var(--accent-terracotta)] pl-4 dark:border-[var(--accent-amber)]">
                      <p className="font-editorial text-[21px] leading-[1.3] italic text-[var(--text-primary)] sm:text-[23px]">
                        {activeInstructor.quote}
                      </p>
                      {activeInstructor.quoteSource && (
                        <footer className="mt-1.5 text-xs text-[var(--text-muted)]">
                          — {activeInstructor.quoteSource}
                        </footer>
                      )}
                    </blockquote>

                    {/* Structured Dossier Tabs: «О мастере» / «Подход и слоты» */}
                    <div className="mt-6">
                      <div
                        role="tablist"
                        aria-label="Разделы досье преподавателя"
                        className="flex items-center gap-6 border-b border-[var(--border-hairline)]"
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={activeTab === 'about'}
                          onClick={() => setActiveTab('about')}
                          className={`relative pb-3 text-xs uppercase tracking-[0.12em] transition-colors ${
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
                          type="button"
                          role="tab"
                          aria-selected={activeTab === 'approach'}
                          onClick={() => setActiveTab('approach')}
                          className={`relative pb-3 text-xs uppercase tracking-[0.12em] transition-colors ${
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

                      <div className="min-h-[175px] pt-5">
                        {activeTab === 'about' ? (
                          <div className="space-y-3.5 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-[15px]">
                            <p>{activeInstructor.bio}</p>
                            <p className="border-t border-[var(--border-hairline)] pt-3.5 text-xs leading-relaxed text-[var(--text-muted)]">
                              {activeInstructor.credentials}
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                            {activeInstructor.approach && (
                              <div>
                                <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                                  Подход к практике
                                </p>
                                <p className="mt-1.5">{activeInstructor.approach}</p>
                              </div>
                            )}

                            <div className="border-l-2 border-[var(--accent-terracotta)]/70 bg-[var(--bg-secondary)]/55 px-4 py-3 dark:border-[var(--accent-amber)]/70">
                              <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                                Групповые классы по абонементу
                              </p>
                              <p className="mt-1.5 text-sm text-[var(--text-primary)]">
                                {activeInstructor.passSlotsSummary}
                              </p>
                            </div>

                            {activeInstructor.extraNote && (
                              <div className="border-t border-[var(--border-hairline)] pt-3 text-xs leading-relaxed text-[var(--text-muted)]">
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

                    {/* External / Direct Contact Links */}
                    {activeInstructor.links.length > 0 && (
                      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--border-hairline)] pt-4 text-xs text-[var(--text-secondary)]">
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
                    )}

                    {/* Primary & Secondary Actions */}
                    <div className="mt-7 flex flex-wrap items-center gap-3.5">
                      <MagneticButton
                        variant="primary"
                        onClick={() => onBookInstructor(activeInstructor)}
                        cursorLabel="Запись"
                        ariaLabel={`Записаться к мастеру: ${activeInstructor.name}`}
                      >
                        <span>Записаться к мастеру</span>
                        <ArrowUpRight size={15} aria-hidden="true" />
                      </MagneticButton>

                      <button
                        type="button"
                        onClick={() => onShowInstructorSchedule(activeInstructor.id)}
                        data-testid={`show-schedule-${activeInstructor.id}`}
                        data-cursor="Слоты"
                        className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[var(--border-hairline-strong)] px-5 py-2.5 text-sm text-[var(--text-primary)] transition-colors hover:border-[var(--accent-terracotta)] hover:text-[var(--accent-terracotta)] dark:hover:border-[var(--accent-amber)] dark:hover:text-[var(--accent-amber)]"
                      >
                        <CalendarDays size={15} aria-hidden="true" />
                        <span>Занятия мастера</span>
                        <ArrowDownRight size={14} aria-hidden="true" />
                      </button>
                    </div>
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
