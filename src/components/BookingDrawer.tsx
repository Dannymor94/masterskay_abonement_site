import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUpRight,
  Check,
  Copy,
  Pencil,
  Phone,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { formatRub, PRICING, STUDIO_INFO } from '../data/studioData';
import {
  buildBookingTelegramMessage,
  buildTelegramSalesUrl,
  type TelegramBookingTarget,
} from '../utils/studioLogic';

interface BookingDrawerProps {
  isOpen: boolean;
  target: TelegramBookingTarget | null;
  onClose: () => void;
}

function getTargetSummary(target: TelegramBookingTarget | null) {
  if (!target) {
    return {
      key: 'none',
      eyebrow: 'Запись через Telegram',
      title: 'Подбор практики',
      meta: STUDIO_INFO.address,
      isPassBooking: true,
    };
  }

  if (target.kind === 'instructor') {
    return {
      key: `instructor:${target.instructor.id}`,
      eyebrow: 'Запись к преподавателю · Telegram',
      title: target.instructor.name,
      meta: `${target.instructor.specialtyLine} · входит в абонемент / разовое ${formatRub(PRICING.singleClass)}`,
      isPassBooking: true,
    };
  }

  if (target.kind === 'slot') {
    const isPass = target.slot.pass;
    return {
      key: `slot:${target.slot.id}`,
      eyebrow: isPass
        ? 'Запись по абонементу · Telegram'
        : 'Уточнение записи · Telegram',
      title: target.slot.title,
      meta: `${target.slot.dayName} · ${target.slot.timeRange} · ${target.slot.instructorName}`,
      isPassBooking: isPass,
    };
  }

  if (target.kind === 'pass') {
    return {
      key: `pass:${target.pass.id}`,
      eyebrow: target.pass.highlighted
        ? 'Пробный абонемент · Telegram'
        : 'Оформление абонемента · Telegram',
      title: `${target.pass.title} — ${target.pass.priceLabel}`,
      meta: target.pass.subtitle,
      isPassBooking: true,
    };
  }

  return {
    key: `consult:${target.sourceInstructor?.id ?? 'general'}`,
    eyebrow: 'Подбор практики · Telegram',
    title: 'Поможем выбрать занятие',
    meta: target.sourceInstructor
      ? `Ориентир: ${target.sourceInstructor.name} · ${STUDIO_INFO.telegramSalesHandle}`
      : `Администратор «Мастерской» · ${STUDIO_INFO.telegramSalesHandle}`,
    isPassBooking: true,
  };
}

async function copyTextWithFallback(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to textarea fallback
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function BookingDrawer({ isOpen, target, onClose }: BookingDrawerProps) {
  const prefersReducedMotion = useReducedMotion();
  const [messageText, setMessageText] = useState('');
  const [isEditingMessage, setIsEditingMessage] = useState(false);
  const [copied, setCopied] = useState(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const primaryActionRef = useRef<HTMLAnchorElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const summary = getTargetSummary(target);
  const defaultMessage = target ? buildBookingTelegramMessage(target) : '';

  // Initialize draft & capture opener element for accessible focus restoration
  useEffect(() => {
    if (!isOpen || !target) return;

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    setMessageText(defaultMessage);
    setIsEditingMessage(false);
    setCopied(false);

    const timer = window.setTimeout(() => {
      primaryActionRef.current?.focus();
    }, 100);

    return () => {
      window.clearTimeout(timer);
    };
  }, [isOpen, summary.key, defaultMessage, target]);

  // Lock body scroll, trap Tab focus inside dialog, close on Escape, restore focus on close
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }

      if (e.key === 'Tab' && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (e.shiftKey) {
          if (active === first || !panelRef.current.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last || !panelRef.current.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (
        previouslyFocusedRef.current &&
        typeof previouslyFocusedRef.current.focus === 'function'
      ) {
        previouslyFocusedRef.current.focus();
      }
    };
  }, [isOpen]);

  const effectiveMessage = messageText.trim() || defaultMessage;
  const telegramHref = buildTelegramSalesUrl(
    effectiveMessage,
    STUDIO_INFO.telegramSalesUrl
  );
  const isModified =
    defaultMessage.length > 0 && messageText.trim() !== defaultMessage.trim();

  const handleCopy = async () => {
    const ok = await copyTextWithFallback(effectiveMessage);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && target && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-drawer-title"
          data-testid="booking-drawer"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#13100E]/65"
          />

          {/* Slide-over panel */}
          <motion.div
            ref={panelRef}
            initial={prefersReducedMotion ? { opacity: 0 } : { x: '100%' }}
            animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { x: '100%' }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex h-full w-full max-w-[440px] flex-col overflow-y-auto border-l border-[var(--border-hairline)] bg-[var(--bg-primary)] px-5 py-6 text-[var(--text-primary)] shadow-2xl sm:px-7 sm:py-7"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                  {summary.eyebrow}
                </p>
                <h2
                  id="booking-drawer-title"
                  className="mt-1.5 font-editorial text-[26px] leading-[1.04] font-light text-[var(--text-primary)] sm:text-[30px]"
                >
                  {summary.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть окно записи"
                data-testid="booking-drawer-close"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline-strong)] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-terracotta)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-terracotta)]"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>

            {/* Compact Context Strip */}
            <div className="mt-4 border-l-2 border-[var(--accent-terracotta)] bg-[var(--bg-secondary)]/65 px-3.5 py-2.5 text-xs leading-relaxed dark:border-[var(--accent-amber)]">
              <p className="font-medium text-[var(--text-primary)]">{summary.meta}</p>
              {!summary.isPassBooking && (
                <p className="mt-1 text-[var(--text-muted)]">
                  Практика вне единого абонемента — администратор {STUDIO_INFO.telegramSalesHandle}{' '}
                  подскажет стоимость и свяжет с преподавателем.
                </p>
              )}
            </div>

            {/* PRIMARY ACTION IMMEDIATELY ACCESSIBLE (Zero friction!) */}
            <div className="mt-5 space-y-2.5">
              <a
                ref={primaryActionRef}
                href={telegramHref}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="booking-telegram-link"
                data-cursor="Telegram"
                className="inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-full bg-[var(--accent-terracotta)] px-6 py-3 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#b24d28] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-terracotta)]"
              >
                <Send size={15} aria-hidden="true" />
                <span>Открыть чат в Telegram</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  data-testid="booking-copy-message"
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-full border border-[var(--border-hairline-strong)] bg-transparent px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-terracotta)] hover:text-[var(--accent-terracotta)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-terracotta)] dark:hover:border-[var(--accent-amber)] dark:hover:text-[var(--accent-amber)]"
                >
                  {copied ? (
                    <>
                      <Check size={14} aria-hidden="true" />
                      <span>Скопировано</span>
                    </>
                  ) : (
                    <>
                      <Copy size={14} aria-hidden="true" />
                      <span>Скопировать текст</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setIsEditingMessage((prev) => !prev)}
                  aria-expanded={isEditingMessage}
                  data-testid="booking-toggle-edit"
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border border-[var(--border-hairline-strong)] px-3.5 py-2 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-terracotta)] hover:text-[var(--text-primary)]"
                >
                  <Pencil size={12} aria-hidden="true" />
                  <span>{isEditingMessage ? 'Готово' : 'Изменить'}</span>
                </button>
              </div>
            </div>

            {/* Secondary: Compact Prefilled Message Preview / Optional Inline Editor */}
            <div className="mt-5 flex flex-1 flex-col">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="telegram-prefill-message"
                  className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]"
                >
                  Подготовленный черновик для {STUDIO_INFO.telegramSalesHandle}
                </label>
                {isModified && (
                  <button
                    type="button"
                    onClick={() => setMessageText(defaultMessage)}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-terracotta)] transition-opacity hover:opacity-80 dark:text-[var(--accent-amber)]"
                  >
                    <RotateCcw size={11} aria-hidden="true" />
                    <span>Сбросить</span>
                  </button>
                )}
              </div>

              {isEditingMessage ? (
                <textarea
                  id="telegram-prefill-message"
                  rows={4}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  data-testid="booking-telegram-message"
                  className="mt-2 w-full resize-y border border-[var(--border-hairline-strong)] bg-[var(--bg-elevated)] p-3 text-xs leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-terracotta)] focus:outline-none sm:text-sm"
                />
              ) : (
                <p
                  data-testid="booking-telegram-preview"
                  className="mt-2 whitespace-pre-line border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/70 p-3 text-xs leading-relaxed text-[var(--text-secondary)]"
                >
                  {effectiveMessage}
                </p>
              )}

              {/* Honest Footer Note + Phone Fallback */}
              <div className="mt-auto pt-6">
                <div className="border-t border-[var(--border-hairline)] pt-4 text-xs text-[var(--text-muted)]">
                  <p className="leading-relaxed">
                    Вы отправляете сообщение самостоятельно в Telegram — запись подтверждает
                    администратор {STUDIO_INFO.telegramSalesHandle}.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span>Или позвоните администратору:</span>
                    <a
                      href={STUDIO_INFO.adminPhoneHref}
                      className="tabular-figures inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)] transition-colors hover:text-[var(--accent-terracotta)] dark:hover:text-[var(--accent-amber)]"
                    >
                      <Phone size={13} aria-hidden="true" />
                      <span>{STUDIO_INFO.adminPhoneDisplay}</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
