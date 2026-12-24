import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Plus } from 'lucide-react';
import {
  CORE_INSTRUCTORS,
  FAQ_ITEMS,
  PASS_OPTIONS,
  PASS_TERMS,
  type PassOption,
} from '../data/studioData';
import { MagneticButton } from './MagneticButton';

interface PassesSectionProps {
  onSelectPass: (pass: PassOption) => void;
}

export function PassesSection({ onSelectPass }: PassesSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);

  const trialPass = PASS_OPTIONS.find((p) => p.highlighted) ?? PASS_OPTIONS[0];
  const standardPasses = PASS_OPTIONS.filter((p) => p.id !== trialPass.id);

  return (
    <section
      id="passes"
      aria-labelledby="passes-heading"
      className="scroll-mt-28 border-b border-[var(--border-hairline)] py-7 sm:py-10 md:scroll-mt-24 lg:py-12"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        {/* Section Heading */}
        <div className="grid grid-cols-1 items-end gap-3 pb-4 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
              ЕДИНЫЙ АБОНЕМЕНТ · ПРАВИЛА · ВОПРОСЫ
            </p>
            <h2
              id="passes-heading"
              className="mt-1.5 font-editorial text-[32px] leading-[0.98] font-light tracking-[-0.02em] text-[var(--text-primary)] sm:text-[44px]"
            >
              Прозрачные{' '}
              <em className="font-light italic text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                абонементы
              </em>
            </h2>
          </div>
          <p className="max-w-prose text-sm leading-relaxed text-[var(--text-secondary)] lg:col-span-5">
            {CORE_INSTRUCTORS.length > 0
              ? 'Один абонемент открывает все групповые практики мастеров «Мастерской» — без привязки к одному направлению.'
              : 'Один абонемент открывает все групповые практики зала с пометкой «Входит в абонемент».'}
          </p>
        </div>

        {/* Visually Highlighted Trial Offer */}
        <div
          data-testid="trial-pass-card"
          className="relative overflow-hidden border-2 border-[var(--accent-terracotta)]/75 bg-[var(--bg-secondary)]/85 p-5 shadow-[0_14px_36px_-22px_rgba(200,90,50,0.45)] sm:p-6 lg:p-7 dark:border-[var(--accent-amber)]/75 dark:bg-[var(--bg-elevated)] dark:shadow-[0_16px_42px_-20px_rgba(234,176,106,0.3)]"
        >
          <span
            aria-hidden="true"
            className="absolute top-0 bottom-0 left-0 w-1 bg-[var(--accent-terracotta)] dark:bg-[var(--accent-amber)]"
          />
          <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                Выгодный старт · Первое знакомство с залом
              </p>
              <h3 className="mt-1 font-editorial text-[28px] leading-[1.02] font-light text-[var(--text-primary)] sm:text-[36px]">
                {trialPass.title}
              </h3>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {trialPass.subtitle}
              </p>
            </div>

            <div className="flex flex-col items-start gap-3.5 sm:flex-row sm:items-center sm:justify-between lg:col-span-6 lg:justify-end lg:gap-7">
              <div className="lg:text-right">
                <p
                  data-testid="trial-pass-price"
                  className="font-editorial text-[38px] leading-none font-light tracking-[-0.03em] whitespace-nowrap text-[var(--text-primary)] sm:text-[44px]"
                >
                  {trialPass.priceLabel.replace(/ /g, '\u202F')}
                </p>
                <p
                  data-testid="trial-pass-per-class"
                  className="tabular-figures mt-1 text-xs font-medium text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]"
                >
                  {trialPass.perClassLabel}
                </p>
              </div>

              <MagneticButton
                variant="primary"
                onClick={() => onSelectPass(trialPass)}
                cursorLabel="Старт"
                ariaLabel={trialPass.ctaLabel}
              >
                <span>{trialPass.ctaLabel}</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </MagneticButton>
            </div>
          </div>
        </div>

        {/* Compact Grid for Standard Passes with Clear Per-Class Pricing */}
        <div className="mt-4 grid grid-cols-1 gap-3 min-[520px]:grid-cols-2 lg:grid-cols-4">
          {standardPasses.map((pass) => (
            <div
              key={pass.id}
              data-testid={`pass-row-${pass.id}`}
              className="flex flex-col justify-between gap-3.5 border border-[var(--border-hairline-strong)] bg-[var(--bg-elevated)]/65 p-4 transition-colors hover:border-[var(--accent-terracotta)]/65 hover:bg-[var(--bg-secondary)]/45"
            >
              <div>
                <h3 className="font-editorial text-[23px] leading-tight font-light text-[var(--text-primary)] sm:text-[25px]">
                  {pass.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {pass.subtitle}
                </p>
              </div>

              <div className="border-t border-[var(--border-hairline)] pt-3">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-editorial text-[26px] leading-none font-normal tracking-[-0.02em] whitespace-nowrap text-[var(--text-primary)]">
                    {pass.priceLabel.replace(/ /g, '\u202F')}
                  </p>
                  <p
                    data-testid={`pass-per-class-${pass.id}`}
                    className="tabular-figures text-xs font-medium text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]"
                  >
                    {pass.perClassLabel}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectPass(pass)}
                  data-cursor="Выбрать"
                  className="mt-3 inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-full border border-[var(--border-hairline-strong)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-terracotta)] hover:bg-[var(--accent-terracotta)] hover:text-[#F4EFE6] dark:hover:border-[var(--accent-amber)] dark:hover:bg-[var(--accent-amber)] dark:hover:text-[#13100E]"
                >
                  <span>{pass.ctaLabel}</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Concise Studio Pass Rules (without decorative numbering) */}
        <div className="mt-6 grid grid-cols-1 gap-3.5 border-b border-[var(--border-hairline)] pb-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {PASS_TERMS.map((term) => (
            <div
              key={term.index}
              className="border-t border-[var(--border-hairline)] pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4"
            >
              <h3 className="text-sm font-medium text-[var(--text-primary)]">
                {term.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {term.text}
              </p>
            </div>
          ))}
        </div>

        {/* 4-Item Clean Editorial FAQ Accordion (collapsed by default to shorten scroll) */}
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-4">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
              Перед первым визитом
            </p>
            <h3 className="mt-1 font-editorial text-[28px] leading-[1.02] font-light text-[var(--text-primary)]">
              Частые вопросы
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Если останутся сомнения, напишите нам в Telegram через любую кнопку записи —
              спокойно подскажем подходящий класс.
            </p>
          </div>

          <div className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)] lg:col-span-8">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${item.id}`}
                    onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                    data-testid={`faq-trigger-${item.id}`}
                    className="flex w-full items-center justify-between gap-4 py-3.5 text-left transition-colors hover:text-[var(--accent-terracotta)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-terracotta)] dark:hover:text-[var(--accent-amber)]"
                  >
                    <span className="font-editorial text-[19px] leading-snug font-normal text-[var(--text-primary)] sm:text-[22px]">
                      {item.question}
                    </span>
                    <Plus
                      size={18}
                      aria-hidden="true"
                      className={`shrink-0 text-[var(--text-muted)] transition-transform duration-300 ${
                        isOpen
                          ? 'rotate-45 text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]'
                          : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`faq-panel-${item.id}`}
                        initial={
                          prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }
                        }
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={
                          prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }
                        }
                        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="pb-3.5 pr-6 text-sm leading-relaxed text-[var(--text-secondary)]">
                          {item.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
