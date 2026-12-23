import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  RefreshCw,
  RotateCcw,
  Send,
} from 'lucide-react';
import { DEMAND_SURVEY_QUESTIONS, STUDIO_INFO } from '../data/studioData';
import {
  buildDemandSurveyRecord,
  buildDemandSurveyTelegramUrl,
  DEMAND_SURVEY_MAX_COMMENT_LENGTH,
  EMPTY_DEMAND_SURVEY_DRAFT,
  formatDemandSurveySummaryText,
  generateSurveyResponseId,
  getAnsweredQuestionsCount,
  submitDemandSurveyToSheets,
  validateDemandSurveyDraft,
  type DemandSurveyDraft,
  type DemandSurveyRecord,
  type DemandSurveySubmitResult,
} from '../utils/demandSurvey';

interface DemandSurveySectionProps {
  activeInstructorId: string;
}

type QuestionId = 'practices' | 'goals' | 'conditions';

const CUSTOM_FIELD_MAP: Record<QuestionId, 'practicesCustom' | 'goalsCustom' | 'conditionsCustom'> =
  {
    practices: 'practicesCustom',
    goals: 'goalsCustom',
    conditions: 'conditionsCustom',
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

export function DemandSurveySection({ activeInstructorId }: DemandSurveySectionProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [draft, setDraft] = useState<DemandSurveyDraft>(EMPTY_DEMAND_SURVEY_DRAFT);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<DemandSurveySubmitResult | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<DemandSurveyRecord | null>(null);
  const [validationNotice, setValidationNotice] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  // Unique responseId per survey attempt (idempotent across retries; reset only on "Пройти заново")
  const draftResponseIdRef = useRef<string>(generateSurveyResponseId());
  const startedAtRef = useRef<number>(Date.now());

  const currentQuestion = DEMAND_SURVEY_QUESTIONS[stepIndex] ?? DEMAND_SURVEY_QUESTIONS[0];
  const isLastStep = stepIndex === DEMAND_SURVEY_QUESTIONS.length - 1;
  const answeredCount = getAnsweredQuestionsCount(draft);

  const selectedIds = draft[currentQuestion.id];
  const customFieldKey = CUSTOM_FIELD_MAP[currentQuestion.id];
  const customValue = draft[customFieldKey];

  const toggleOption = (optionId: string) => {
    setValidationNotice(null);
    setDraft((prev) => {
      const list = prev[currentQuestion.id];
      const exists = list.includes(optionId);
      return {
        ...prev,
        [currentQuestion.id]: exists
          ? list.filter((id) => id !== optionId)
          : [...list, optionId],
      };
    });
  };

  const handleCustomChange = (value: string) => {
    setValidationNotice(null);
    setDraft((prev) => ({
      ...prev,
      [customFieldKey]: value,
    }));
  };

  const performSubmit = async (existingRecord?: DemandSurveyRecord) => {
    if (isSubmitting) return;

    const record =
      existingRecord ??
      buildDemandSurveyRecord(draft, {
        responseId: draftResponseIdRef.current,
        activeMaster: activeInstructorId,
        search: typeof window !== 'undefined' ? window.location.search : '',
        referrer: typeof document !== 'undefined' ? document.referrer : '',
        elapsedMs: Date.now() - startedAtRef.current,
      });

    setValidationNotice(null);
    setIsSubmitting(true);

    const result = await submitDemandSurveyToSheets({
      ...record,
      // Re-compute elapsed time on retry so TOO_FAST retries succeed cleanly
      elapsedMs: Math.max(record.elapsedMs, Date.now() - startedAtRef.current),
    });

    setSubmittedRecord(record);
    setSubmitResult(result);
    setIsSubmitting(false);
  };

  const handleSubmit = async () => {
    const validationError = validateDemandSurveyDraft(draft);
    if (validationError) {
      setValidationNotice(validationError);
      return;
    }
    await performSubmit();
  };

  const handleRetrySameResponseId = async () => {
    if (!submittedRecord) return;
    await performSubmit(submittedRecord);
  };

  const handleReset = () => {
    setDraft(EMPTY_DEMAND_SURVEY_DRAFT);
    setStepIndex(0);
    setSubmitResult(null);
    setSubmittedRecord(null);
    setValidationNotice(null);
    setCopiedSummary(false);
    draftResponseIdRef.current = generateSurveyResponseId();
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
      className="scroll-mt-28 border-b border-[var(--border-hairline)] py-10 sm:py-14 md:scroll-mt-24 lg:py-16"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12 lg:gap-10">
          {/* Left editorial intro */}
          <div className="lg:col-span-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
              АНОНИМНЫЙ ОПРОС · 3 ВОПРОСА
            </p>
            <h2
              id="survey-heading"
              className="mt-2 font-editorial text-[34px] leading-[1] font-light tracking-[-0.02em] text-[var(--text-primary)] sm:text-[42px]"
            >
              Подскажите, какие{' '}
              <em className="font-light italic text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                практики
              </em>{' '}
              вам нужны
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              Три коротких анонимных вопроса помогут нам развивать расписание «Мастерской» под
              реальный запрос гостей. Займёт меньше минуты — контакты указывать не нужно.
            </p>

            {/* Step pills */}
            <div className="mt-5 flex items-center gap-2" aria-label="Шаги опроса">
              {DEMAND_SURVEY_QUESTIONS.map((q, idx) => {
                const isCurrent = !submitResult && idx === stepIndex;
                const isFilled =
                  draft[q.id].length > 0 || draft[CUSTOM_FIELD_MAP[q.id]].trim().length > 0;
                return (
                  <button
                    key={q.id}
                    type="button"
                    disabled={Boolean(submitResult) || isSubmitting}
                    onClick={() => setStepIndex(idx)}
                    data-testid={`survey-step-tab-${idx + 1}`}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 text-[11px] tracking-[0.08em] transition-colors ${
                      isCurrent
                        ? 'border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)] text-[#FFFFFF]'
                        : isFilled
                          ? 'border-[var(--accent-terracotta)]/55 bg-[var(--bg-secondary)] text-[var(--text-primary)]'
                          : 'border-[var(--border-hairline-strong)] text-[var(--text-muted)] hover:border-[var(--accent-terracotta)]'
                    }`}
                  >
                    <span className="tabular-figures">{q.stepNumber}</span>
                    {isFilled && !isCurrent && <Check size={11} aria-hidden="true" />}
                  </button>
                );
              })}
              <span className="tabular-figures ml-1 text-[11px] text-[var(--text-muted)]">
                Заполнено: {answeredCount}/3
              </span>
            </div>
          </div>

          {/* Right compact interactive card */}
          <div className="lg:col-span-8">
            <div className="relative border border-[var(--border-hairline-strong)] bg-[var(--bg-elevated)]/75 p-5 sm:p-7">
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
                  value={draft.website}
                  onChange={(e) => setDraft((prev) => ({ ...prev, website: e.target.value }))}
                />
              </div>

              {!submitResult ? (
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-hairline)] pb-3.5">
                    <span className="tabular-figures text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                      Вопрос {currentQuestion.stepNumber} из 0{DEMAND_SURVEY_QUESTIONS.length}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {currentQuestion.hint}
                    </span>
                  </div>

                  <h3
                    data-testid="survey-question-title"
                    className="mt-4 font-editorial text-[26px] leading-[1.12] font-light text-[var(--text-primary)] sm:text-[32px]"
                  >
                    {currentQuestion.title}
                  </h3>

                  {/* Multi-select option buttons */}
                  <div
                    role="group"
                    aria-label={currentQuestion.title}
                    className="mt-4 flex flex-wrap gap-2"
                  >
                    {currentQuestion.options.map((option) => {
                      const isChecked = selectedIds.includes(option.id);
                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={isChecked}
                          onClick={() => toggleOption(option.id)}
                          data-testid={`survey-option-${option.id}`}
                          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-left text-xs leading-snug transition-colors sm:text-[13px] ${
                            isChecked
                              ? 'border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)] text-[#FFFFFF]'
                              : 'border-[var(--border-hairline-strong)] bg-[var(--bg-primary)]/70 text-[var(--text-secondary)] hover:border-[var(--accent-terracotta)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {isChecked && <Check size={12} aria-hidden="true" className="shrink-0" />}
                          <span>{option.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom answer input */}
                  <div className="mt-5">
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
                      value={customValue}
                      onChange={(e) => handleCustomChange(e.target.value)}
                      placeholder={currentQuestion.customPlaceholder}
                      data-testid={`survey-custom-${currentQuestion.id}`}
                      className="mt-2 w-full border-b border-[var(--border-hairline-strong)] bg-transparent pb-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/65 focus:border-[var(--accent-terracotta)] focus:outline-none"
                    />
                  </div>

                  {/* Dedicated Free Comment on Step 3 */}
                  {isLastStep && (
                    <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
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
                        value={draft.comment}
                        onChange={(e) => {
                          setValidationNotice(null);
                          setDraft((prev) => ({ ...prev, comment: e.target.value }));
                        }}
                        placeholder="Если хотите уточнить детали — напишите в свободной форме"
                        data-testid="survey-free-comment"
                        className="mt-2 w-full resize-y border border-[var(--border-hairline-strong)] bg-[var(--bg-primary)]/60 p-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/65 focus:border-[var(--accent-terracotta)] focus:outline-none"
                      />
                    </div>
                  )}

                  {validationNotice && (
                    <p
                      role="alert"
                      data-testid="survey-validation-error"
                      className="mt-3 text-xs text-[var(--status-error)]"
                    >
                      {validationNotice}
                    </p>
                  )}

                  {/* Footer controls */}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
                    <button
                      type="button"
                      onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                      disabled={stepIndex === 0}
                      className="inline-flex min-h-[40px] items-center gap-1.5 text-xs uppercase tracking-[0.1em] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] disabled:pointer-events-none disabled:opacity-35"
                    >
                      <ArrowLeft size={14} aria-hidden="true" />
                      <span>Назад</span>
                    </button>

                    {!isLastStep ? (
                      <button
                        type="button"
                        onClick={() =>
                          setStepIndex((prev) =>
                            Math.min(DEMAND_SURVEY_QUESTIONS.length - 1, prev + 1)
                          )
                        }
                        data-testid="survey-next-step"
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--surface-inverted)] px-5 py-2 text-xs font-medium uppercase tracking-[0.09em] text-[var(--ink-inverted)] transition-opacity hover:opacity-90"
                      >
                        <span>Следующий вопрос</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={handleSubmit}
                        data-testid="survey-submit"
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-5 py-2 text-xs font-medium uppercase tracking-[0.09em] text-[#FFFFFF] transition-colors hover:bg-[#b24d28] disabled:opacity-60"
                      >
                        <span>{isSubmitting ? 'Сохраняем...' : 'Отправить ответы'}</span>
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </button>
                    )}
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
                      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--accent-terracotta)]/50 bg-[var(--accent-terracotta)]/10 text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                        <Check size={16} aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="font-editorial text-[26px] leading-tight font-light text-[var(--text-primary)]">
                          Спасибо! Ваши ответы сохранены
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                          ID ответа:{' '}
                          <span className="tabular-figures font-medium text-[var(--text-primary)]">
                            {submitResult.responseId}
                          </span>
                          {submitResult.recordedAt ? ` · ${submitResult.recordedAt}` : ''}
                          {submitResult.alreadySaved
                            ? ' (повторная запись не создавалась).'
                            : '.'}{' '}
                          Если хотите сразу подобрать занятие — отправьте подборку администратору в
                          Telegram (в этом случае администратор увидит ваш профиль).
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--accent-terracotta)]/50 bg-[var(--accent-terracotta)]/10 text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                        <AlertCircle size={16} aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="font-editorial text-[26px] leading-tight font-light text-[var(--text-primary)]">
                          {submitResult.status === 'unconfigured'
                            ? 'Опрос временно недоступен'
                            : 'Не удалось подтвердить сохранение в таблицу'}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {submitResult.status === 'unconfigured'
                            ? 'Сохранение пока недоступно.'
                            : submitResult.message}{' '}
                          Ваши
                          ответы готовы ниже — их можно отправить администратору{' '}
                          {STUDIO_INFO.telegramSalesHandle} или скопировать. При отправке в Telegram администратор увидит ваш профиль.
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
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={handleRetrySameResponseId}
                            data-testid="survey-retry"
                            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--surface-inverted)] px-5 py-2 text-xs font-medium text-[var(--ink-inverted)] transition-opacity hover:opacity-90 disabled:opacity-60"
                          >
                            <RefreshCw size={13} aria-hidden="true" />
                            <span>{isSubmitting ? 'Повторяем...' : 'Повторить отправку'}</span>
                          </button>
                        )}

                        <a
                          href={buildDemandSurveyTelegramUrl(submittedRecord)}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid="survey-telegram-send"
                          className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-5 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#b24d28]"
                        >
                          <Send size={13} aria-hidden="true" />
                          <span>Отправить в Telegram</span>
                          <ArrowUpRight size={13} aria-hidden="true" />
                        </a>

                        <button
                          type="button"
                          onClick={handleCopySummary}
                          data-testid="survey-copy-summary"
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--border-hairline-strong)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-terracotta)]"
                        >
                          {copiedSummary ? (
                            <>
                              <Check size={13} aria-hidden="true" />
                              <span>Скопировано</span>
                            </>
                          ) : (
                            <>
                              <Copy size={13} aria-hidden="true" />
                              <span>Скопировать ответы</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={handleReset}
                          className="inline-flex min-h-[42px] items-center gap-1.5 px-3 py-2 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                        >
                          <RotateCcw size={12} aria-hidden="true" />
                          <span>Пройти заново</span>
                        </button>
                      </div>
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
