import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUpRight,
  Check,
  Copy,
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
      meta: `${target.instructor.specialtyLine} · единый абонемент / разовое ${formatRub(PRICING.singleClass)}`,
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

export function BookingDrawer({ isOpen, target, onClose }: BookingDrawerProps) {
  const prefersReducedMotion = useReducedMotion();
  const [messageText, setMessageText] = useState('');
  const [copied, setCopied] = useState(false);

  const primaryActionRef = useRef<HTMLAnchorElement>(null);
  const summary = getTargetSummary(target);
  const defaultMessage = target ? buildBookingTelegramMessage(target) : '';

  useEffect(() => {
    if (!isOpen || !target) return;
    setMessageText(defaultMessage);
    setCopied(false);

    const timer = window.setTimeout(() => {
      primaryActionRef.current?.focus();
    }, 140);
    return () => window.clearTimeout(timer);
  }, [isOpen, summary.key, defaultMessage, target]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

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
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#1B1714]/60"
          />

          {/* Slide-over panel */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { x: '100%' }}
            animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { x: '100%' }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex h-full w-full max-w-[460px] flex-col overflow-y-auto border-l border-[var(--border-hairline)] bg-[var(--bg-primary)] px-5 py-6 text-[var(--text-primary)] shadow-2xl sm:px-8 sm:py-8"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4 sm:pb-5">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                  {summary.eyebrow}
                </p>
                <h2
                  id="booking-drawer-title"
                  className="mt-1.5 font-editorial text-[28px] leading-[1.04] font-light text-[var(--text-primary)] sm:text-[32px]"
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

            {/* Context Summary Strip */}
            <div
              className={`mt-5 border-l-2 bg-[var(--bg-secondary)]/65 px-4 py-3 text-xs leading-relaxed ${
                summary.isPassBooking
                  ? 'border-[var(--accent-terracotta)] text-[var(--text-secondary)]'
                  : 'border-[var(--border-hairline-strong)] text-[var(--text-secondary)]'
              }`}
            >
              <p className="font-medium text-[var(--text-primary)]">{summary.meta}</p>
              <p className="mt-1.5 text-[var(--text-muted)]">
                {summary.isPassBooking
                  ? `Запись ведётся напрямую в Telegram администратора ${STUDIO_INFO.telegramSalesHandle} — мы уже подготовили сообщение с вашим выбором.`
                  : `Эта практика не входит в единый абонемент. Администратор ${STUDIO_INFO.telegramSalesHandle} подскажет актуальную стоимость и свяжет с преподавателем.`}
              </p>
            </div>

            {/* Editable Prefilled Telegram Message */}
            <div className="mt-5 flex flex-1 flex-col">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="telegram-prefill-message"
                  className="block text-[11px] uppercase tracking-[0.13em] text-[var(--text-muted)]"
                >
                  Текст сообщения для Telegram
                </label>
                {isModified && (
                  <button
                    type="button"
                    onClick={() => setMessageText(defaultMessage)}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-terracotta)] transition-opacity hover:opacity-80 dark:text-[var(--accent-amber)]"
                  >
                    <RotateCcw size={11} aria-hidden="true" />
                    <span>Сбросить шаблон</span>
                  </button>
                )}
              </div>

              <textarea
                id="telegram-prefill-message"
                rows={5}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                data-testid="booking-telegram-message"
                className="mt-2 w-full resize-y border border-[var(--border-hairline-strong)] bg-[var(--bg-elevated)]/75 p-3.5 text-sm leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-terracotta)] focus:outline-none"
              />

              <p className="mt-2.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
                При переходе в Telegram сообщение подставится в поле ввода автоматически. Если
                приложение не подставило текст — нажмите кнопку копирования ниже и вставьте его
                в чат с {STUDIO_INFO.telegramSalesHandle}.
              </p>

              {/* Direct Telegram & Copy Actions */}
              <div className="mt-6 space-y-3">
                <a
                  ref={primaryActionRef}
                  href={telegramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="booking-telegram-link"
                  data-cursor="Telegram"
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-full bg-[var(--accent-terracotta)] px-6 py-3 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#b24d28] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-terracotta)]"
                >
                  <Send size={15} aria-hidden="true" />
                  <span>Открыть чат в Telegram</span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={handleCopy}
                  data-testid="booking-copy-message"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[var(--border-hairline-strong)] bg-transparent px-5 py-2.5 text-xs font-medium uppercase tracking-[0.1em] text-[var(--text-primary)] transition-colors hover:border-[var(--accent-terracotta)] hover:text-[var(--accent-terracotta)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-terracotta)] dark:hover:border-[var(--accent-amber)] dark:hover:text-[var(--accent-amber)]"
                >
                  {copied ? (
                    <>
                      <Check size={14} aria-hidden="true" />
                      <span>Текст скопирован</span>
                    </>
                  ) : (
                    <>
                      <Copy size={14} aria-hidden="true" />
                      <span>Скопировать текст сообщения</span>
                    </>
                  )}
                </button>
              </div>

              {/* Transparent Footer Note + Phone Fallback */}
              <div className="mt-auto pt-7">
                <div className="border-t border-[var(--border-hairline)] pt-4 text-xs text-[var(--text-muted)]">
                  <p className="leading-relaxed">
                    Заявка подтверждается после вашего сообщения в Telegram — сайт не хранит
                    личные данные и не оформляет запись автоматически.
                  </p>
                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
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
