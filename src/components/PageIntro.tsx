import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDownRight } from 'lucide-react';
import { PAGE_INTRO, STUDIO_INFO } from '../data/studioData';

interface PageIntroProps {
  onOpenTrialPass: () => void;
}

export function PageIntro({ onOpenTrialPass }: PageIntroProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      aria-labelledby="page-intro-heading"
      className="border-b border-[var(--border-hairline)] pt-8 pb-7 sm:pt-12 sm:pb-10 lg:pt-14 lg:pb-11"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12 lg:gap-10">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7"
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
              {PAGE_INTRO.eyebrow}
            </p>
            <h1
              id="page-intro-heading"
              className="mt-3 font-editorial text-[40px] leading-[0.95] font-light tracking-[-0.025em] text-[var(--text-primary)] sm:text-[56px] lg:text-[64px]"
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
            <p className="max-w-prose text-sm leading-relaxed text-[var(--text-secondary)] sm:text-[15px]">
              {PAGE_INTRO.lead}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--border-hairline)] pt-3.5 text-xs">
              <button
                type="button"
                onClick={onOpenTrialPass}
                data-cursor="Пробный"
                className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-terracotta)] transition-opacity hover:opacity-80 dark:text-[var(--accent-amber)]"
              >
                <span>2 пробных за 1 000 ₽</span>
                <ArrowDownRight size={14} aria-hidden="true" />
              </button>
              <span aria-hidden="true" className="text-[var(--border-hairline-strong)]">
                |
              </span>
              <a
                href="#schedule"
                className="text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
              >
                Расписание {STUDIO_INFO.schedulePeriod}
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
