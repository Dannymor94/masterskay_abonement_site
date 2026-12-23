import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Plus } from 'lucide-react';
import {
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
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0]?.id ?? null);

  const trialPass = PASS_OPTIONS.find((p) => p.highlighted) ?? PASS_OPTIONS[0];
  const standardPasses = PASS_OPTIONS.filter((p) => p.id !== trialPass.id);

  return (
    <section
      id="passes"
      aria-labelledby="passes-heading"
      className="scroll-mt-28 border-b border-[var(--border-hairline)] py-10 sm:py-13 md:scroll-mt-24 lg:py-16"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        {/* Section Heading */}
        <div className="grid grid-cols-1 items-end gap-4 pb-6 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
              ЕДИНЫЙ АБОНЕМЕНТ · ПРАВИЛА · ВОПРОСЫ
            </p>
            <h2
              id="passes-heading"
              className="mt-2.5 font-editorial text-[36px] leading-[0.98] font-light tracking-[-0.02em] text-[var(--text-primary)] sm:text-[48px]"
            >
              Прозрачные{' '}
              <em className="font-light italic text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                абонементы
              </em>
            </h2>
          </div>
          <p className="max-w-prose text-sm leading-relaxed text-[var(--text-secondary)] lg:col-span-5">
            Один абонемент открывает все групповые практики Александра Исаева, Владимира
            Догадайло и Елены Медведевой — без привязки к одному направлению.
          </p>
        </div>

        {/* Highlighted Trial Offer Strip */}
        <div className="relative border border-[var(--accent-terracotta)]/45 bg-[var(--bg-secondary)]/65 p-6 sm:p-8 lg:p-10">
          <span
            aria-hidden="true"
            className="absolute top-0 bottom-0 left-0 w-[3px] bg-[var(--accent-terracotta)]"
          />
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                Первое знакомство с залом
              </p>
              <h3 className="mt-2 font-editorial text-[32px] leading-[1.02] font-light text-[var(--text-primary)] sm:text-[40px]">
                {trialPass.title}
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {trialPass.subtitle}
              </p>
            </div>

            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between lg:col-span-6 lg:justify-end lg:gap-8">
              <div className="lg:text-right">
                <p
                  data-testid="trial-pass-price"
                  className="font-editorial text-[42px] leading-none font-light tracking-[-0.03em] whitespace-nowrap text-[var(--text-primary)] sm:text-[48px]"
                >
                  {trialPass.priceLabel.replace(/ /g, '\u202F')}
                </p>
                <p className="tabular-figures mt-1 text-xs text-[var(--text-muted)]">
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

        {/* Architectural Hairline Pricing Strip (Standard Passes) */}
        <div className="mt-6 divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
          {standardPasses.map((pass) => (
            <div
              key={pass.id}
              data-testid={`pass-row-${pass.id}`}
              className="group flex flex-col justify-between gap-4 py-5 transition-colors hover:bg-[var(--bg-secondary)]/35 sm:flex-row sm:items-center sm:px-3"
            >
              <div className="min-w-0 flex-1">
                <h3 className="font-editorial text-[26px] leading-tight font-light text-[var(--text-primary)] sm:text-[30px]">
                  {pass.title}
                </h3>
                <p className="mt-1 text-xs text-[var(--text-muted)] sm:text-sm">
                  {pass.subtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-5 sm:justify-end sm:gap-8">
                <div className="sm:text-right">
                  <p className="font-editorial text-[28px] leading-none font-normal tracking-[-0.02em] whitespace-nowrap text-[var(--text-primary)] sm:text-[32px]">
                    {pass.priceLabel.replace(/ /g, '\u202F')}
                  </p>
                  <p className="tabular-figures mt-1 text-[11px] text-[var(--text-muted)]">
                    {pass.perClassLabel}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectPass(pass)}
                  data-cursor="Выбрать"
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--border-hairline-strong)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-terracotta)] hover:bg-[var(--accent-terracotta)] hover:text-[#F4EFE6] dark:hover:border-[var(--accent-amber)] dark:hover:bg-[var(--accent-amber)] dark:hover:text-[#1B1714]"
                >
                  <span>{pass.ctaLabel}</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Concise Studio Pass Rules */}
        <div className="mt-9 grid grid-cols-1 gap-5 border-b border-[var(--border-hairline)] pb-9 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {PASS_TERMS.map((term) => (
            <div
              key={term.index}
              className="border-t border-[var(--border-hairline)] pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5"
            >
              <span className="tabular-figures inline-flex items-center gap-2 text-[11px] tracking-[0.14em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                <span>{term.index}</span>
                {term.index === '03' && (
                  <span
                    aria-hidden="true"
                    className="hidden h-2 w-2 rounded-full bg-[var(--accent-terracotta)] md:inline-block"
                  />
                )}
              </span>
              <h3 className="mt-1.5 text-sm font-medium text-[var(--text-primary)]">
                {term.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                {term.text}
              </p>
            </div>
          ))}
        </div>

        {/* 4-Item Clean Editorial FAQ Accordion */}
        <div className="mt-9 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-4">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
              Перед первым визитом
            </p>
            <h3 className="mt-2 font-editorial text-[32px] leading-[1.02] font-light text-[var(--text-primary)]">
              Частые вопросы
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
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
                    className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors hover:text-[var(--accent-terracotta)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-terracotta)] dark:hover:text-[var(--accent-amber)]"
                  >
                    <span className="font-editorial text-[22px] leading-snug font-normal text-[var(--text-primary)] sm:text-[24px]">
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
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="pb-5 pr-8 text-sm leading-relaxed text-[var(--text-secondary)]">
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
