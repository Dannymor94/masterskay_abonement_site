import { useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  HelpCircle,
  RefreshCw,
  RotateCcw,
  Send,
  SkipForward,
} from 'lucide-react';
import { DEMAND_SURVEY_QUESTIONS, STUDIO_INFO } from '../data/studioData';
import {
  buildDemandSurveyRecord,
  buildDemandSurveyTelegramUrl,
  computeDemandSurveyDraftFingerprint,
  DEMAND_SURVEY_MAX_COMMENT_LENGTH,
  DEMAND_SURVEY_UNSURE_OPTION_ID,
  DEMAND_SURVEY_UNSURE_OPTION_LABEL,
  EMPTY_DEMAND_SURVEY_DRAFT,
  formatDemandSurveySummaryText,
  generateSurveyResponseId,
  getAnsweredQuestionsCount,
  resolveSurveyResponseIdForSubmission,
  submitDemandSurveyToSheets,
  validateDemandSurveyDraft,
  type DemandSurveyDraft,
  type DemandSurveyRecord,
  type DemandSurveySubmitResult,
} from '../utils/demandSurvey';

interface DemandSurveySectionProps {
  /** Only set when the visitor actively chose an instructor during the session (null on direct visit) */
  selectedMasterId: string | null;
  /** Original landing URL snapshot captured on mount so subsequent clicks don't spoof deep-link attribution */
  landingSearch?: string;
  landingHash?: string;
  landingPathname?: string;
}

type QuestionId = 'practices' | 'goals' | 'conditions';

const CUSTOM_FIELD_MAP: Record<QuestionId, 'practicesCustom' | 'goalsCustom' | 'conditionsCustom'> =
  {
    practices: 'practicesCustom',
    goals: 'goalsCustom',
    conditions: 'conditionsCustom',
  };

const STEP_SHORT_LABELS: Record<QuestionId, string> = {
  practices: 'Практики',
  goals: 'Запрос',
  conditions: 'Условия',
};

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function DemandSurveySection({
  selectedMasterId,
  landingSearch,
  landingHash,
  landingPathname,
}: DemandSurveySectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [stepIndex, setStepIndex] = useState(0);
  const [stepDirection, setStepDirection] = useState<1 | -1>(1);
  const [draft, setDraft] = useState<DemandSurveyDraft>(EMPTY_DEMAND_SURVEY_DRAFT);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<DemandSurveySubmitResult | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<DemandSurveyRecord | null>(null);
  const [validationNotice, setValidationNotice] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  // Unique responseId per survey attempt: preserved on unchanged retries, rotated if visitor edits answers
  const draftResponseIdRef = useRef<string>(generateSurveyResponseId());
  const lastSubmittedFingerprintRef = useRef<string | null>(null);
  const startedAtRef = useRef<number>(Date.now());
  const cardRef = useRef<HTMLDivElement>(null);
  const questionHeadingRef = useRef<HTMLHeadingElement>(null);

  const currentQuestion = DEMAND_SURVEY_QUESTIONS[stepIndex] ?? DEMAND_SURVEY_QUESTIONS[0];
  const isLastStep = stepIndex === DEMAND_SURVEY_QUESTIONS.length - 1;
  const answeredCount = getAnsweredQuestionsCount(draft);

  const selectedIds = draft[currentQuestion.id];
  const customFieldKey = CUSTOM_FIELD_MAP[currentQuestion.id];
  const customValue = draft[customFieldKey];
  const isUnsureSelected = selectedIds.includes(DEMAND_SURVEY_UNSURE_OPTION_ID);

  const goToStep = (nextIndex: number) => {
    if (isSubmitting || submitResult) return;
    const bounded = Math.max(0, Math.min(DEMAND_SURVEY_QUESTIONS.length - 1, nextIndex));
    if (bounded === stepIndex) return;

    setStepDirection(bounded > stepIndex ? 1 : -1);
    setValidationNotice(null);
    setStepIndex(bounded);

    window.requestAnimationFrame(() => {
      if (cardRef.current) {
        const rect = cardRef.current.getBoundingClientRect();
        const stickyOffset = window.innerWidth < 768 ? 104 : 88;
        if (rect.top < stickyOffset) {
          const targetTop = window.scrollY + rect.top - stickyOffset;
          window.scrollTo({
            top: Math.max(0, targetTop),
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
          });
        }
      }
      questionHeadingRef.current?.focus({ preventScroll: true });
    });
  };

  const toggleOption = (optionId: string) => {
    if (isSubmitting) return;
    setValidationNotice(null);
    setDraft((prev) => {
      const list = prev[currentQuestion.id];
      const exists = list.includes(optionId);

      if (optionId === DEMAND_SURVEY_UNSURE_OPTION_ID) {
        return {
          ...prev,
          [currentQuestion.id]: exists ? [] : [DEMAND_SURVEY_UNSURE_OPTION_ID],
        };
      }

      const withoutUnsure = list.filter((id) => id !== DEMAND_SURVEY_UNSURE_OPTION_ID);
      return {
        ...prev,
        [currentQuestion.id]: exists
          ? withoutUnsure.filter((id) => id !== optionId)
          : [...withoutUnsure, optionId],
      };
    });
  };

  const handleCustomChange = (value: string) => {
    if (isSubmitting) return;
    setValidationNotice(null);
    setDraft((prev) => ({
      ...prev,
      [customFieldKey]: value,
    }));
  };

  const performSubmit = async (existingRecord?: DemandSurveyRecord) => {
    if (isSubmitting) return;

    let frozenRecord: DemandSurveyRecord;
    if (existingRecord) {
      // Exact unchanged retry: reuse the frozen payload and responseId so zero duplicates are created
      frozenRecord = existingRecord;
    } else {
      // P0 Idempotency: keep responseId if answers are unchanged, rotate if visitor edited any answer
      const nextFingerprint = computeDemandSurveyDraftFingerprint(draft);
      const { responseId } = resolveSurveyResponseIdForSubmission({
        currentResponseId: draftResponseIdRef.current,
        lastSubmittedFingerprint: lastSubmittedFingerprintRef.current,
        nextDraftFingerprint: nextFingerprint,
      });
      draftResponseIdRef.current = responseId;
      lastSubmittedFingerprintRef.current = nextFingerprint;

      frozenRecord = buildDemandSurveyRecord(draft, {
        responseId,
        selectedMaster: selectedMasterId,
        search:
          landingSearch ??
          (typeof window !== 'undefined' ? window.location.search : ''),
        hash:
          landingHash ??
          (typeof window !== 'undefined' ? window.location.hash : ''),
        pathname:
          landingPathname ??
          (typeof window !== 'undefined' ? window.location.pathname : ''),
        referrer: typeof document !== 'undefined' ? document.referrer : '',
        elapsedMs: Date.now() - startedAtRef.current,
      });
    }

    setValidationNotice(null);
    setSubmittedRecord(frozenRecord);
    setIsSubmitting(true);

    const result = await submitDemandSurveyToSheets({
      ...frozenRecord,
      // Re-compute elapsed time on retry so TOO_FAST retries succeed cleanly while preserving answers & responseId
      elapsedMs: Math.max(frozenRecord.elapsedMs, Date.now() - startedAtRef.current),
    });

    setSubmitResult(result);
    setIsSubmitting(false);
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    const validationError = validateDemandSurveyDraft(draft);
    if (validationError) {
      setValidationNotice(validationError);
      return;
    }
    await performSubmit();
  };

  const handleRetrySameResponseId = async () => {
    if (!submittedRecord || isSubmitting) return;
    await performSubmit(submittedRecord);
  };

  const handleBackToEdit = () => {
    if (isSubmitting) return;
    setSubmitResult(null);
  };

  const handleReset = () => {
    if (isSubmitting) return;
    setDraft(EMPTY_DEMAND_SURVEY_DRAFT);
    setStepIndex(0);
    setStepDirection(1);
    setSubmitResult(null);
    setSubmittedRecord(null);
    setValidationNotice(null);
    setCopiedSummary(false);
    draftResponseIdRef.current = generateSurveyResponseId();
    lastSubmittedFingerprintRef.current = null;
    startedAtRef.current = Date.now();
  };

  const handleCopySummary = async () => {
    if (!submittedRecord) return;
    const ok = await copyText(formatDemandSurveySummaryText(submittedRecord));
    if (ok) {
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2500);
    }
  };

  return (
    <section
      id="survey"
      aria-labelledby="survey-heading"
      data-testid="demand-survey-section"
      className="scroll-mt-28 border-b border-[var(--border-hairline)] py-7 sm:py-10 md:scroll-mt-24 lg:py-12"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-10">
          {/* Left editorial intro — concise on mobile to minimize scrolling */}
          <div className="lg:col-span-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
              ИССЛЕДОВАНИЕ СПРОСА · АНОНИМНО
            </p>
            <h2
              id="survey-heading"
              className="mt-2 font-editorial text-[32px] leading-[1.02] font-light tracking-[-0.02em] text-[var(--text-primary)] sm:text-[40px]"
            >
              Подскажите, какие{' '}
              <em className="font-light italic text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                практики
              </em>{' '}
              вам нужны
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
              Три вопроса и поле для пожеланий помогут нам развивать расписание под реальный
              запрос гостей. Любой вопрос можно пропустить — контакты оставлять не нужно.
            </p>

            <div className="mt-4 hidden items-center gap-2 text-xs text-[var(--text-muted)] lg:flex">
              <span className="tabular-figures font-medium text-[var(--text-primary)]">
                {answeredCount} из 3
              </span>
              <span>вопросов отмечено · займёт ~40 секунд</span>
            </div>
          </div>

          {/* Right compact interactive card */}
          <div className="lg:col-span-8">
            <div
              ref={cardRef}
              aria-busy={isSubmitting}
              className="relative border border-[var(--border-hairline-strong)] bg-[var(--bg-elevated)]/82 p-4 shadow-[var(--shadow-card)] sm:p-6"
            >
              <span
                aria-hidden="true"
                className="absolute top-0 bottom-0 left-0 w-[3px] bg-[var(--accent-terracotta)] dark:bg-[var(--accent-amber)]"
              />

              {/* Hidden anti-spam honeypot field */}
              <div aria-hidden="true" className="sr-only">
                <label htmlFor="survey-website-hp">Сайт</label>
                <input
                  id="survey-website-hp"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  disabled={isSubmitting}
                  value={draft.website}
                  onChange={(e) => setDraft((prev) => ({ ...prev, website: e.target.value }))}
                />
              </div>

              {!submitResult ? (
                <div>
                  {/* Compact Step Switcher Bar right inside the card for effortless mobile navigation */}
                  <div
                    role="tablist"
                    aria-label="Вопросы опроса"
                    className="grid grid-cols-3 gap-1.5 border-b border-[var(--border-hairline)] pb-3.5"
                  >
                    {DEMAND_SURVEY_QUESTIONS.map((q, idx) => {
                      const isCurrent = idx === stepIndex;
                      const isFilled =
                        draft[q.id].length > 0 ||
                        draft[CUSTOM_FIELD_MAP[q.id]].trim().length > 0;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          role="tab"
                          aria-selected={isCurrent}
                          disabled={isSubmitting}
                          onClick={() => goToStep(idx)}
                          data-testid={`survey-step-tab-${idx + 1}`}
                          className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border px-2 py-1.5 text-[11px] transition-colors disabled:pointer-events-none disabled:opacity-50 sm:px-3 ${
                            isCurrent
                              ? 'border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)] font-medium text-[#FFFFFF] dark:border-[var(--accent-amber)] dark:bg-[var(--accent-amber)] dark:text-[#14100d]'
                              : isFilled
                                ? 'border-[var(--accent-terracotta)]/55 bg-[var(--bg-secondary)] text-[var(--text-primary)]'
                                : 'border-[var(--border-hairline-strong)] text-[var(--text-muted)] hover:border-[var(--accent-terracotta)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <span className="tabular-figures">{q.stepNumber}</span>
                          <span className="truncate">{STEP_SHORT_LABELS[q.id]}</span>
                          {isFilled && !isCurrent && (
                            <Check size={11} aria-hidden="true" className="shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Animated question body */}
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={currentQuestion.id}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : { opacity: 0, x: stepDirection * 14 }
                      }
                      animate={{ opacity: 1, x: 0 }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : { opacity: 0, x: stepDirection * -14 }
                      }
                      transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: 'easeOut' }}
                    >
                      <div className="mt-3.5 flex flex-wrap items-baseline justify-between gap-2">
                        <h3
                          ref={questionHeadingRef}
                          tabIndex={-1}
                          data-testid="survey-question-title"
                          className="font-editorial text-[24px] leading-[1.12] font-light text-[var(--text-primary)] outline-none sm:text-[30px]"
                        >
                          {currentQuestion.title}
                        </h3>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {currentQuestion.hint}
                        </span>
                      </div>

                      {/* Compact 2-column Multi-select options + «Пока не знаю» */}
                      <div
                        role="group"
                        aria-label={currentQuestion.title}
                        data-testid="survey-options-grid"
                        className="mt-3 grid grid-cols-1 gap-1.5 min-[360px]:grid-cols-2 sm:gap-2"
                      >
                        {currentQuestion.options.map((option) => {
                          const isChecked = selectedIds.includes(option.id);
                          return (
                            <button
                              key={option.id}
                              type="button"
                              disabled={isSubmitting}
                              aria-pressed={isChecked}
                              onClick={() => toggleOption(option.id)}
                              data-testid={`survey-option-${option.id}`}
                              className={`flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-2 text-left text-xs leading-snug transition-colors disabled:pointer-events-none disabled:opacity-55 sm:px-3.5 sm:text-[13px] ${
                                isChecked
                                  ? 'border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)] text-[#FFFFFF] dark:border-[var(--accent-amber)] dark:bg-[var(--accent-amber)] dark:text-[#14100d]'
                                  : 'border-[var(--border-hairline-strong)] bg-[var(--bg-primary)]/75 text-[var(--text-secondary)] hover:border-[var(--accent-terracotta)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              {isChecked && (
                                <Check size={12} aria-hidden="true" className="shrink-0" />
                              )}
                              <span>{option.label}</span>
                            </button>
                          );
                        })}

                        {/* Dedicated «Пока не знаю» option on every question */}
                        <button
                          type="button"
                          disabled={isSubmitting}
                          aria-pressed={isUnsureSelected}
                          onClick={() => toggleOption(DEMAND_SURVEY_UNSURE_OPTION_ID)}
                          data-testid="survey-option-unsure"
                          className={`flex min-h-[38px] items-center gap-1.5 rounded-xl border border-dashed px-3 py-2 text-left text-xs leading-snug transition-colors disabled:pointer-events-none disabled:opacity-55 sm:px-3.5 sm:text-[13px] ${
                            currentQuestion.options.length % 2 === 0
                              ? 'min-[360px]:col-span-2 min-[360px]:justify-center'
                              : ''
                          } ${
                            isUnsureSelected
                              ? 'border-[var(--surface-inverted)] bg-[var(--surface-inverted)] text-[var(--ink-inverted)]'
                              : 'border-[var(--border-hairline-strong)] bg-transparent text-[var(--text-muted)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {isUnsureSelected ? (
                            <Check size={12} aria-hidden="true" className="shrink-0" />
                          ) : (
                            <HelpCircle size={12} aria-hidden="true" className="shrink-0 opacity-75" />
                          )}
                          <span>{DEMAND_SURVEY_UNSURE_OPTION_LABEL}</span>
                        </button>
                      </div>

                      {/* Compact Custom answer input */}
                      <div className="mt-4">
                        <label
                          htmlFor={`survey-custom-${currentQuestion.id}`}
                          className="block text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]"
                        >
                          Свой вариант{' '}
                          <span className="normal-case tracking-normal opacity-80">
                            (необязательно)
                          </span>
                        </label>
                        <input
                          id={`survey-custom-${currentQuestion.id}`}
                          type="text"
                          maxLength={300}
                          disabled={isSubmitting}
                          readOnly={isSubmitting}
                          value={customValue}
                          onChange={(e) => handleCustomChange(e.target.value)}
                          placeholder={currentQuestion.customPlaceholder}
                          data-testid={`survey-custom-${currentQuestion.id}`}
                          className="mt-1.5 w-full border-b border-[var(--border-hairline-strong)] bg-transparent pb-1.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/65 focus:border-[var(--accent-terracotta)] focus:outline-none disabled:opacity-55"
                        />
                      </div>

                      {/* Dedicated Free Comment on Step 3 */}
                      {isLastStep && (
                        <div className="mt-4 border-t border-[var(--border-hairline)] pt-3.5">
                          <label
                            htmlFor="survey-free-comment"
                            className="block text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]"
                          >
                            Свободный комментарий{' '}
                            <span className="normal-case tracking-normal opacity-80">
                              (пожелания по времени, формату или преподавателям)
                            </span>
                          </label>
                          <textarea
                            id="survey-free-comment"
                            rows={2}
                            maxLength={DEMAND_SURVEY_MAX_COMMENT_LENGTH}
                            disabled={isSubmitting}
                            readOnly={isSubmitting}
                            value={draft.comment}
                            onChange={(e) => {
                              if (isSubmitting) return;
                              setValidationNotice(null);
                              setDraft((prev) => ({ ...prev, comment: e.target.value }));
                            }}
                            placeholder="Напишите в свободной форме — контакты оставлять не нужно"
                            data-testid="survey-free-comment"
                            className="mt-1.5 w-full resize-y border border-[var(--border-hairline-strong)] bg-[var(--bg-primary)]/60 p-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/65 focus:border-[var(--accent-terracotta)] focus:outline-none disabled:opacity-55"
                          />
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>

                  {validationNotice && (
                    <p
                      role="alert"
                      data-testid="survey-validation-error"
                      className="mt-3 text-xs text-[var(--status-error)]"
                    >
                      {validationNotice}
                    </p>
                  )}

                  {/* Compact Footer Controls with Skip support */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border-hairline)] pt-3.5">
                    <button
                      type="button"
                      onClick={() => goToStep(stepIndex - 1)}
                      disabled={stepIndex === 0 || isSubmitting}
                      className="inline-flex min-h-[40px] items-center gap-1.5 text-xs uppercase tracking-[0.1em] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] disabled:pointer-events-none disabled:opacity-35"
                    >
                      <ArrowLeft size={14} aria-hidden="true" />
                      <span>Назад</span>
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      {!isLastStep ? (
                        <>
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => goToStep(stepIndex + 1)}
                            data-testid="survey-skip-step"
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--border-hairline-strong)] px-3.5 py-1.5 text-xs text-[var(--text-muted)] transition-colors hover:border-[var(--text-primary)] hover:text-[var(--text-primary)] disabled:pointer-events-none disabled:opacity-45"
                          >
                            <SkipForward size={13} aria-hidden="true" />
                            <span>Пропустить</span>
                          </button>

                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => goToStep(stepIndex + 1)}
                            data-testid="survey-next-step"
                            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--surface-inverted)] px-5 py-2 text-xs font-medium uppercase tracking-[0.09em] text-[var(--ink-inverted)] transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-50"
                          >
                            <span>Далее</span>
                            <ArrowRight size={14} aria-hidden="true" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={handleSubmit}
                          data-testid="survey-submit"
                          className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-5 py-2 text-xs font-medium uppercase tracking-[0.09em] text-[#FFFFFF] transition-colors hover:bg-[#b24d28] disabled:pointer-events-none disabled:opacity-65 dark:bg-[var(--accent-amber)] dark:text-[#14100d] dark:hover:bg-[#f1be7f]"
                        >
                          <span>{isSubmitting ? 'Отправляем...' : 'Отправить ответы'}</span>
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  data-testid="survey-result"
                  data-status={submitResult.status}
                  aria-live="polite"
                  className="space-y-4"
                >
                  {submitResult.status === 'saved' ? (
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--accent-terracotta)]/50 bg-[var(--accent-terracotta)]/10 text-[var(--accent-terracotta)] dark:border-[var(--accent-amber)]/50 dark:text-[var(--accent-amber)]">
                        <Check size={16} aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="font-editorial text-[26px] leading-tight font-light text-[var(--text-primary)]">
                          Спасибо! Ваши ответы сохранены
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                          Номер ответа:{' '}
                          <span className="tabular-figures font-medium text-[var(--text-primary)]">
                            {submitResult.responseId}
                          </span>
                          {submitResult.recordedAt ? ` · ${submitResult.recordedAt}` : ''}
                          {submitResult.alreadySaved
                            ? ' (ответ уже был учтён ранее, дубль не создавался).'
                            : '.'}{' '}
                          Мы учтём ваши пожелания при обновлении расписания «Мастерской».
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--accent-terracotta)]/50 bg-[var(--accent-terracotta)]/10 text-[var(--accent-terracotta)] dark:border-[var(--accent-amber)]/50 dark:text-[var(--accent-amber)]">
                        <AlertCircle size={16} aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="font-editorial text-[26px] leading-tight font-light text-[var(--text-primary)]">
                          Не удалось подтвердить отправку
                        </h3>
                        <p
                          data-testid="survey-error-message"
                          className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]"
                        >
                          {submitResult.status === 'unconfigured'
                            ? submitResult.reason
                            : submitResult.message}
                        </p>
                      </div>
                    </div>
                  )}

                  {submittedRecord && (
                    <>
                      <pre
                        data-testid="survey-summary-preview"
                        className="overflow-x-auto whitespace-pre-wrap border border-[var(--border-hairline)] bg-[var(--bg-primary)]/75 p-3.5 font-sans text-xs leading-relaxed text-[var(--text-secondary)]"
                      >
                        {formatDemandSurveySummaryText(submittedRecord)}
                      </pre>

                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        {submitResult.status === 'error' && (
                          <>
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={handleRetrySameResponseId}
                              data-testid="survey-retry"
                              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-5 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#b24d28] disabled:opacity-60 dark:bg-[var(--accent-amber)] dark:text-[#14100d]"
                            >
                              <RefreshCw size={13} aria-hidden="true" />
                              <span>{isSubmitting ? 'Повторяем...' : 'Повторить отправку'}</span>
                            </button>

                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={handleBackToEdit}
                              data-testid="survey-back-to-edit"
                              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--border-hairline-strong)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-terracotta)]"
                            >
                              <ArrowLeft size={13} aria-hidden="true" />
                              <span>Изменить ответы</span>
                            </button>
                          </>
                        )}

                        <a
                          href={buildDemandSurveyTelegramUrl(submittedRecord)}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid="survey-telegram-send"
                          className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[var(--accent-terracotta)]/55 bg-[var(--bg-secondary)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-terracotta)] dark:border-[var(--accent-amber)]/55"
                        >
                          <Send size={13} aria-hidden="true" />
                          <span>Обсудить подборку в Telegram</span>
                          <ArrowUpRight size={13} aria-hidden="true" />
                        </a>

                        <button
                          type="button"
                          onClick={handleCopySummary}
                          data-testid="survey-copy-summary"
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--border-hairline-strong)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
                        >
                          {copiedSummary ? (
                            <>
                              <Check size={13} aria-hidden="true" />
                              <span>Скопировано</span>
                            </>
                          ) : (
                            <>
                              <Copy size={13} aria-hidden="true" />
                              <span>Скопировать</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={handleReset}
                          className="inline-flex min-h-[42px] items-center gap-1.5 px-3 py-2 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                        >
                          <RotateCcw size={12} aria-hidden="true" />
                          <span>Пройти заново</span>
                        </button>
                      </div>

                      <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                        Опрос полностью анонимен. Переход в Telegram ({STUDIO_INFO.telegramSalesHandle})
                        необязателен — если захотите подобрать занятие лично, сообщение придёт от
                        вашего аккаунта.
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
