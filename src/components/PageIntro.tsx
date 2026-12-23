import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDownRight } from 'lucide-react';
import { PAGE_INTRO } from '../data/studioData';

interface PageIntroProps {
  onOpenTrialPass: () => void;
}

export function PageIntro({ onOpenTrialPass }: PageIntroProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      aria-labelledby="page-intro-heading"
      className="border-b border-[var(--border-hairline)] pt-5 pb-5 sm:pt-10 sm:pb-9 lg:pt-14 lg:pb-11"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-end gap-4 sm:gap-6 lg:grid-cols-12 lg:gap-10">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7"
          >
            <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-[var(--accent-terracotta)] sm:text-[11px] sm:tracking-[0.16em] dark:text-[var(--accent-amber)]">
              {PAGE_INTRO.eyebrow}
            </p>
            <h1
              id="page-intro-heading"
              className="mt-2 font-editorial text-[34px] leading-[0.96] font-light tracking-[-0.025em] text-[var(--text-primary)] sm:mt-3 sm:text-[54px] lg:text-[64px]"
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
            transition={{ duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5 lg:pb-1"
          >
            <p className="max-w-prose text-[13.5px] leading-relaxed text-[var(--text-secondary)] sm:text-[15px]">
              {PAGE_INTRO.lead}
            </p>
            <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-[var(--border-hairline)] pt-3.5 sm:mt-4">
              <button
                type="button"
                onClick={onOpenTrialPass}
                data-cursor="Пробный"
                data-testid="hero-trial-cta"
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-5 py-2 text-xs font-medium tracking-[0.01em] text-[#FFFFFF] transition-all duration-300 hover:bg-[#b24d28] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-terracotta)] sm:text-[13px]"
              >
                <span>2 пробных за 1 000 ₽</span>
                <ArrowDownRight size={14} aria-hidden="true" />
              </button>
              <a
                href="#schedule"
                className="inline-flex min-h-[38px] items-center text-xs text-[var(--text-muted)] underline decoration-[var(--border-hairline-strong)] underline-offset-4 transition-colors hover:text-[var(--text-primary)] hover:decoration-[var(--accent-terracotta)] sm:text-[13px]"
              >
                Расписание занятий
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
