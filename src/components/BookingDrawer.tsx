import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Check, Mail, Phone, Send, X } from 'lucide-react';
import {
  STUDIO_INFO,
  type CoreInstructor,
  type PassOption,
  type ScheduleSlot,
} from '../data/studioData';
import {
  buildMailtoBookingHref,
  formatRussianPhone,
  validateBookingForm,
  type BookingSubmissionRecord,
  type BookingValidationErrors,
} from '../utils/studioLogic';
import { MagneticButton } from './MagneticButton';

export type BookingTarget =
  | { kind: 'instructor'; instructor: CoreInstructor }
  | { kind: 'slot'; slot: ScheduleSlot }
  | { kind: 'pass'; pass: PassOption };

interface BookingDrawerProps {
  isOpen: boolean;
  target: BookingTarget | null;
  onClose: () => void;
  onSubmitBooking: (record: BookingSubmissionRecord) => void;
}

function getTargetSummary(target: BookingTarget | null) {
  if (!target) {
    return {
      key: 'none',
      eyebrow: 'Запись в Мастерскую',
      title: 'Выбор практики',
      meta: STUDIO_INFO.address,
      isPassBooking: true,
      ctaLabel: 'Отправить заявку',
      telegramUrl: undefined as string | undefined,
    };
  }

  if (target.kind === 'instructor') {
    return {
      key: `instructor:${target.instructor.id}`,
      eyebrow: 'Запись к преподавателю',
      title: target.instructor.name,
      meta: `${target.instructor.specialtyLine} · единый абонемент / разовое 900 ₽`,
      isPassBooking: true,
      ctaLabel: `Записаться к ${target.instructor.dativeName}`,
      telegramUrl: target.instructor.telegramDirectUrl,
    };
  }

  if (target.kind === 'slot') {
    const isPass = target.slot.pass;
    return {
      key: `slot:${target.slot.id}`,
      eyebrow: isPass
        ? 'Онлайн-запись · по абонементу'
        : 'Запрос через преподавателя',
      title: target.slot.title,
      meta: `${target.slot.dayName}, ${target.slot.dateLabel} · ${target.slot.timeRange} · ${target.slot.instructorName}`,
      isPassBooking: isPass,
      ctaLabel: isPass ? 'Подтвердить запись' : 'Оставить запрос администратору',
      telegramUrl: undefined as string | undefined,
    };
  }

  return {
    key: `pass:${target.pass.id}`,
    eyebrow: target.pass.highlighted ? 'Пробный абонемент' : 'Оформление абонемента',
    title: `${target.pass.title} — ${target.pass.priceLabel}`,
    meta: target.pass.subtitle,
    isPassBooking: true,
    ctaLabel: 'Оформить заявку на абонемент',
    telegramUrl: undefined as string | undefined,
  };
}

export function BookingDrawer({
  isOpen,
  target,
  onClose,
  onSubmitBooking,
}: BookingDrawerProps) {
  const prefersReducedMotion = useReducedMotion();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<BookingValidationErrors>({});
  const [submittedRecord, setSubmittedRecord] =
    useState<BookingSubmissionRecord | null>(null);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const prevOpenRef = useRef<boolean>(false);

  const summary = getTargetSummary(target);
  const targetKey = summary.key;

  // Reset form strictly when transitioning to open or switching booking target
  useEffect(() => {
    const justOpened = isOpen && !prevOpenRef.current;
    prevOpenRef.current = isOpen;

    if (justOpened || isOpen) {
      setErrors({});
      setSubmittedRecord(null);
      setNote('');
      if (justOpened) {
        const timer = window.setTimeout(() => nameInputRef.current?.focus(), 140);
        return () => window.clearTimeout(timer);
      }
    }
  }, [isOpen, targetKey]);

  // Escape key & body scroll lock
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

  const handlePhoneChange = (raw: string) => {
    const formatted = formatRussianPhone(raw);
    setPhone(formatted);
    if (errors.phone) {
      setErrors((prev) => ({ ...prev, phone: undefined }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateBookingForm({ name, phone, note });
    if (validation.name || validation.phone) {
      setErrors(validation);
      return;
    }

    const record: BookingSubmissionRecord = {
      id: `booking-${Date.now()}`,
      contextTitle: summary.title,
      contextMeta: summary.meta,
      guestName: name.trim(),
      phone: phone.trim(),
      note: note.trim(),
      isPassBooking: summary.isPassBooking,
      createdAt: new Date().toISOString(),
    };

    onSubmitBooking(record);
    setSubmittedRecord(record);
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
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex h-full w-full max-w-[460px] flex-col overflow-y-auto border-l border-[var(--border-hairline)] bg-[var(--bg-primary)] px-6 py-7 text-[var(--text-primary)] shadow-2xl sm:px-8 sm:py-8"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                  {summary.eyebrow}
                </p>
                <h2
                  id="booking-drawer-title"
                  className="mt-1.5 font-editorial text-[30px] leading-[1.04] font-light text-[var(--text-primary)]"
                >
                  {summary.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть окно записи"
                data-testid="booking-drawer-close"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline-strong)] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-terracotta)] hover:text-[var(--text-primary)]"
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
              {!summary.isPassBooking && (
                <p className="mt-1.5 text-[var(--text-muted)]">
                  Это занятие не входит в единый абонемент — запись и оплата проходят напрямую
                  через преподавателя. Оставьте контакты ниже, и администратор передаст запрос,
                  или позвоните по номеру{' '}
                  <a
                    href={STUDIO_INFO.adminPhoneHref}
                    className="whitespace-nowrap font-medium text-[var(--text-primary)] underline underline-offset-2"
                  >
                    {STUDIO_INFO.adminPhoneDisplay}
                  </a>
                  .
                </p>
              )}
            </div>

            {/* Content: Form or Confirmation */}
            {!submittedRecord ? (
              <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-1 flex-col">
                <div className="space-y-5">
                  <div>
                    <label
                      htmlFor="booking-guest-name"
                      className="block text-[11px] uppercase tracking-[0.13em] text-[var(--text-muted)]"
                    >
                      Ваше имя
                    </label>
                    <input
                      ref={nameInputRef}
                      id="booking-guest-name"
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      placeholder="Например, Анна"
                      data-testid="booking-name-input"
                      className="mt-2 w-full border-b border-[var(--border-hairline-strong)] bg-transparent pb-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60 focus:border-[var(--accent-terracotta)] focus:outline-none"
                    />
                    {errors.name && (
                      <p
                        role="alert"
                        data-testid="booking-name-error"
                        className="mt-1.5 text-xs text-[var(--status-error)]"
                      >
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="booking-guest-phone"
                      className="block text-[11px] uppercase tracking-[0.13em] text-[var(--text-muted)]"
                    >
                      Телефон
                    </label>
                    <input
                      id="booking-guest-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      placeholder="+7 (9XX) XXX-XX-XX"
                      data-testid="booking-phone-input"
                      className="tabular-figures mt-2 w-full border-b border-[var(--border-hairline-strong)] bg-transparent pb-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60 focus:border-[var(--accent-terracotta)] focus:outline-none"
                    />
                    {errors.phone && (
                      <p
                        role="alert"
                        data-testid="booking-phone-error"
                        className="mt-1.5 text-xs text-[var(--status-error)]"
                      >
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="booking-guest-note"
                      className="block text-[11px] uppercase tracking-[0.13em] text-[var(--text-muted)]"
                    >
                      Комментарий{' '}
                      <span className="normal-case tracking-normal opacity-75">
                        (необязательно)
                      </span>
                    </label>
                    <textarea
                      id="booking-guest-note"
                      rows={3}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Например: приду впервые, нужен коврик, удобнее вечернее время"
                      data-testid="booking-note-input"
                      className="mt-2 w-full resize-none border border-[var(--border-hairline-strong)] bg-[var(--bg-elevated)]/60 p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60 focus:border-[var(--accent-terracotta)] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-auto pt-8">
                  <MagneticButton
                    type="submit"
                    variant="primary"
                    className="w-full"
                    cursorLabel="Готово"
                    ariaLabel={summary.ctaLabel}
                  >
                    <span>{summary.ctaLabel}</span>
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </MagneticButton>

                  <p className="mt-3.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
                    Отправляя заявку, вы соглашаетесь на обработку контактных данных для
                    подтверждения записи. {STUDIO_INFO.bookingNote}.
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-4 text-xs text-[var(--text-muted)]">
                    <span>Администратор зала:</span>
                    <a
                      href={STUDIO_INFO.adminPhoneHref}
                      className="tabular-figures inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)] transition-colors hover:text-[var(--accent-terracotta)] dark:hover:text-[var(--accent-amber)]"
                    >
                      <Phone size={13} aria-hidden="true" />
                      <span>{STUDIO_INFO.adminPhoneDisplay}</span>
                    </a>
                  </div>
                </div>
              </form>
            ) : (
              <div
                data-testid="booking-confirmation"
                className="mt-6 flex flex-1 flex-col justify-between"
              >
                <div>
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--accent-terracotta)]/50 bg-[var(--accent-terracotta)]/10 text-[var(--accent-terracotta)] dark:border-[var(--accent-amber)]/50 dark:text-[var(--accent-amber)]">
                    <Check size={20} aria-hidden="true" />
                  </div>

                  <h3 className="mt-4 font-editorial text-[32px] leading-[1.04] font-light text-[var(--text-primary)]">
                    Заявка принята,{' '}
                    <em className="italic">{submittedRecord.guestName}</em>
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                    Мы зафиксировали ваш запрос и свяжемся по номеру{' '}
                    <span className="tabular-figures font-medium text-[var(--text-primary)]">
                      {submittedRecord.phone}
                    </span>
                    , чтобы подтвердить место в зале.
                  </p>

                  <div className="mt-5 space-y-2 border-t border-b border-[var(--border-hairline)] py-4 text-xs">
                    <div className="flex justify-between gap-4">
                      <span className="text-[var(--text-muted)]">Выбор</span>
                      <span className="text-right font-medium text-[var(--text-primary)]">
                        {submittedRecord.contextTitle}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[var(--text-muted)]">Адрес зала</span>
                      <span className="text-right text-[var(--text-secondary)]">
                        ул. Фурмановская, 79/41
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-col gap-2.5 text-xs">
                    <a
                      href={STUDIO_INFO.adminPhoneHref}
                      className="inline-flex items-center justify-between border border-[var(--border-hairline-strong)] px-4 py-3 text-[var(--text-primary)] transition-colors hover:border-[var(--accent-terracotta)]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Phone size={14} aria-hidden="true" />
                        Позвонить администратору
                      </span>
                      <span className="tabular-figures text-[var(--text-muted)]">
                        {STUDIO_INFO.adminPhoneDisplay}
                      </span>
                    </a>

                    <a
                      href={buildMailtoBookingHref(
                        STUDIO_INFO.email,
                        submittedRecord.contextTitle,
                        submittedRecord.contextMeta,
                        submittedRecord.guestName,
                        submittedRecord.phone,
                        submittedRecord.note
                      )}
                      className="inline-flex items-center justify-between border border-[var(--border-hairline)] px-4 py-3 text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-terracotta)] hover:text-[var(--text-primary)]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Mail size={14} aria-hidden="true" />
                        Продублировать на почту
                      </span>
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </a>

                    {summary.telegramUrl && (
                      <a
                        href={summary.telegramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-between border border-[var(--border-hairline)] px-4 py-3 text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-terracotta)] hover:text-[var(--text-primary)]"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Send size={14} aria-hidden="true" />
                          Группа Елены в Telegram
                        </span>
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="mt-8">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full rounded-full border border-[var(--border-hairline-strong)] py-3 text-xs uppercase tracking-[0.12em] text-[var(--text-primary)] transition-colors hover:border-[var(--accent-terracotta)]"
                  >
                    Вернуться на страницу
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
