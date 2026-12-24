import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, Send } from 'lucide-react';
import { formatRub, PAGE_INTRO, PRICING } from '../data/studioData';

interface PageIntroProps {
  onOpenTrialPass: () => void;
  onOpenConsult: () => void;
}

export function PageIntro({ onOpenTrialPass, onOpenConsult }: PageIntroProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      aria-labelledby="page-intro-heading"
      className="border-b border-[var(--border-hairline)] pt-4 pb-4 sm:pt-7 sm:pb-6 lg:pt-9 lg:pb-8"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-end gap-3.5 sm:gap-5 lg:grid-cols-12 lg:gap-10">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7"
          >
            <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-[var(--accent-terracotta)] sm:text-[11px] sm:tracking-[0.16em] dark:text-[var(--accent-amber)]">
              {PAGE_INTRO.eyebrow}
            </p>
            <h1
              id="page-intro-heading"
              className="mt-1.5 font-editorial text-[32px] leading-[0.96] font-light tracking-[-0.025em] text-[var(--text-primary)] sm:mt-2 sm:text-[48px] lg:text-[58px]"
            >
              {PAGE_INTRO.headlinePrefix}{' '}
              <em className="font-light italic text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                {PAGE_INTRO.headlineItalic}
              </em>{' '}
              {PAGE_INTRO.headlineSuffix}
            </h1>
          </motion.div>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.56, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5 lg:pb-0.5"
          >
            <p className="max-w-prose text-[13.5px] leading-relaxed text-[var(--text-secondary)] sm:text-[15px]">
              {PAGE_INTRO.lead}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-2 border-t border-[var(--border-hairline)] pt-3">
              <button
                type="button"
                onClick={onOpenTrialPass}
                data-cursor="Telegram"
                data-testid="hero-trial-cta"
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-5 py-2 text-xs font-medium tracking-[0.01em] text-[#FFFFFF] transition-colors duration-300 hover:bg-[#b24d28] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-terracotta)] sm:text-[13px]"
              >
                <Send size={13} aria-hidden="true" />
                <span>
                  {PRICING.trialClasses} пробных за {formatRub(PRICING.trialPrice)}
                </span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onOpenConsult}
                data-testid="hero-consult-cta"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--border-hairline-strong)] px-4 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-terracotta)] hover:text-[var(--accent-terracotta)] sm:text-[13px] dark:hover:border-[var(--accent-amber)] dark:hover:text-[var(--accent-amber)]"
              >
                <span>Подобрать занятие</span>
              </button>

              <a
                href="#schedule"
                className="inline-flex min-h-[36px] items-center text-xs text-[var(--text-secondary)] underline decoration-[var(--border-hairline-strong)] underline-offset-4 transition-colors hover:text-[var(--text-primary)] hover:decoration-[var(--accent-terracotta)] sm:text-[13px]"
              >
                Расписание
              </a>
            </div>

            {/* Subtle, noticeable entry to the 3-question anonymous demand research survey */}
            <div className="mt-2.5 flex items-center">
              <a
                href="#survey"
                data-testid="hero-survey-link"
                className="group inline-flex min-h-[34px] items-center gap-1.5 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--accent-terracotta)] dark:hover:text-[var(--accent-amber)]"
              >
                <span className="underline decoration-[var(--border-hairline-strong)] underline-offset-4 group-hover:decoration-current">
                  Помогите выбрать расписание · 3 анонимных вопроса
                </span>
                <ArrowDown
                  size={12}
                  aria-hidden="true"
                  className="transition-transform duration-300 group-hover:translate-y-0.5"
                />
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
