import { DEMAND_SURVEY_QUESTIONS, STUDIO_INFO } from '../data/studioData';
import { buildTelegramSalesUrl } from './studioLogic';

export const DEMAND_SURVEY_VERSION = 'v1.0';
export const DEMAND_SURVEY_MIN_ELAPSED_MS = 2500;
export const DEMAND_SURVEY_MAX_COMMENT_LENGTH = 1000;
export const DEMAND_SURVEY_TIMEOUT_MS = 15_000;
export const DEMAND_SURVEY_UNSURE_OPTION_ID = 'unsure';
export const DEMAND_SURVEY_UNSURE_OPTION_LABEL = 'Пока не знаю';

export interface DemandSurveyDraft {
  practices: string[];
  practicesCustom: string;
  goals: string[];
  goalsCustom: string;
  conditions: string[];
  conditionsCustom: string;
  comment: string;
  /** Hidden anti-spam honeypot field — must stay empty */
  website: string;
}

/**
 * Anonymous structured payload matching the 8 columns of «Исследование спроса»:
 * 1. ID ответа (responseId)
 * 2. Дата и время (native Date written on server)
 * 3. Интересующие направления (practices + practicesCustom)
 * 4. Потребности (needs + needsCustom)
 * 5. Условия посещения (conditions + conditionsCustom)
 * 6. Свободный комментарий (comment)
 * 7. Источник перехода (source)
 * 8. Версия опроса (surveyVersion)
 */
export interface DemandSurveyRecord {
  responseId: string;
  submittedAt: string;
  practices: string[];
  practicesCustom: string;
  needs: string[];
  needsCustom: string;
  conditions: string[];
  conditionsCustom: string;
  comment: string;
  source: string;
  surveyVersion: string;
  elapsedMs: number;
  website: string;
}

export type DemandSurveySubmitResult =
  | {
      status: 'saved';
      responseId: string;
      recordedAt?: string;
      rowNumber?: number;
      alreadySaved?: boolean;
    }
  | { status: 'unconfigured'; reason: string }
  | { status: 'error'; code?: string; message: string };

export const EMPTY_DEMAND_SURVEY_DRAFT: DemandSurveyDraft = {
  practices: [],
  practicesCustom: '',
  goals: [],
  goalsCustom: '',
  conditions: [],
  conditionsCustom: '',
  comment: '',
  website: '',
};

export function generateSurveyResponseId(now: Date = new Date()): string {
  const ts = now.getTime().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `mst-${ts}-${rand}`;
}

/**
 * Deterministic fingerprint of all user-authored survey answers.
 * Used to preserve the exact responseId across retries of unchanged answers
 * while rotating responseId whenever the visitor edits any answer.
 */
export function computeDemandSurveyDraftFingerprint(draft: DemandSurveyDraft): string {
  const normalizeList = (items: readonly string[]) =>
    [...items]
      .map((item) => item.trim())
      .filter(Boolean)
      .sort();

  return JSON.stringify({
    practices: normalizeList(draft.practices),
    practicesCustom: draft.practicesCustom.trim(),
    goals: normalizeList(draft.goals),
    goalsCustom: draft.goalsCustom.trim(),
    conditions: normalizeList(draft.conditions),
    conditionsCustom: draft.conditionsCustom.trim(),
    comment: draft.comment.trim(),
  });
}

/**
 * Resolves the responseId to use for a submission attempt:
 * - Unchanged draft retry -> keeps currentResponseId (idempotent, zero duplicates).
 * - Edited draft after a previous attempt -> generates a brand-new responseId so GAS
 *   can never falsely confirm an earlier saved version as the newly edited submission.
 */
export function resolveSurveyResponseIdForSubmission(params: {
  currentResponseId: string;
  lastSubmittedFingerprint: string | null;
  nextDraftFingerprint: string;
  generateId?: () => string;
}): { responseId: string; rotated: boolean } {
  if (
    params.lastSubmittedFingerprint !== null &&
    params.lastSubmittedFingerprint !== params.nextDraftFingerprint
  ) {
    const createId = params.generateId ?? (() => generateSurveyResponseId());
    return { responseId: createId(), rotated: true };
  }
  return { responseId: params.currentResponseId, rotated: false };
}

export function hasDemandSurveyAnswers(draft: DemandSurveyDraft): boolean {
  return (
    draft.practices.length > 0 ||
    draft.practicesCustom.trim().length > 0 ||
    draft.goals.length > 0 ||
    draft.goalsCustom.trim().length > 0 ||
    draft.conditions.length > 0 ||
    draft.conditionsCustom.trim().length > 0 ||
    draft.comment.trim().length > 0
  );
}

export function getAnsweredQuestionsCount(draft: DemandSurveyDraft): number {
  let count = 0;
  if (draft.practices.length > 0 || draft.practicesCustom.trim().length > 0) count += 1;
  if (draft.goals.length > 0 || draft.goalsCustom.trim().length > 0) count += 1;
  if (draft.conditions.length > 0 || draft.conditionsCustom.trim().length > 0) count += 1;
  return count;
}

export function validateDemandSurveyDraft(draft: DemandSurveyDraft): string | null {
  if (!hasDemandSurveyAnswers(draft)) {
    return 'Отметьте хотя бы один вариант (или «Пока не знаю») либо оставьте короткий комментарий.';
  }
  if (draft.comment.trim().length > DEMAND_SURVEY_MAX_COMMENT_LENGTH) {
    return `Свободный комментарий не должен превышать ${DEMAND_SURVEY_MAX_COMMENT_LENGTH} символов.`;
  }
  return null;
}

function extractExplicitDeepLinkMaster(search: string, hash: string, pathname: string): string {
  try {
    const params = new URLSearchParams(search);
    const fromQuery = (params.get('master') ?? params.get('instructor'))?.trim();
    if (fromQuery) return fromQuery;
  } catch {
    // ignore malformed query
  }

  const hashMatch = hash.match(/master=([^&#]+)/i);
  if (hashMatch?.[1]) {
    try {
      return decodeURIComponent(hashMatch[1]).trim();
    } catch {
      return hashMatch[1].trim();
    }
  }

  const pathMatch = pathname.match(/\/(?:master|instructor)\/([^/?#]+)/i);
  if (pathMatch?.[1]) {
    try {
      return decodeURIComponent(pathMatch[1]).trim();
    } catch {
      return pathMatch[1].trim();
    }
  }

  return '';
}

/**
 * Builds clean, unbiased traffic attribution for column «Источник перехода»:
 * - UTM tags when present (`utm:...`)
 * - Personal instructor deep link ONLY when explicitly opened via URL (`card:...`)
 * - Selected instructor ONLY when the visitor actively switched/interacted (`selected:...`)
 * - Never attributes the default first instructor on a plain direct visit!
 */
export function buildTrafficSource(meta: {
  selectedMaster?: string | null;
  search: string;
  hash?: string;
  pathname?: string;
  referrer: string;
}): string {
  const parts: string[] = [];

  try {
    const params = new URLSearchParams(meta.search);
    const utmSource = params.get('utm_source')?.trim();
    const utmMedium = params.get('utm_medium')?.trim();
    const utmCampaign = params.get('utm_campaign')?.trim();

    if (utmSource) {
      const utmLabel = [utmSource, utmMedium, utmCampaign].filter(Boolean).join('/');
      parts.push(`utm:${utmLabel}`);
    }
  } catch {
    // ignore malformed search
  }

  const explicitDeepLinkMaster = extractExplicitDeepLinkMaster(
    meta.search,
    meta.hash ?? '',
    meta.pathname ?? ''
  );
  const chosenMaster = meta.selectedMaster?.trim() ?? '';

  if (explicitDeepLinkMaster) {
    parts.push(`card:${explicitDeepLinkMaster}`);
    if (chosenMaster && chosenMaster !== explicitDeepLinkMaster) {
      parts.push(`selected:${chosenMaster}`);
    }
  } else if (chosenMaster) {
    parts.push(`selected:${chosenMaster}`);
  }

  if (meta.referrer) {
    try {
      const refHost = new URL(meta.referrer).hostname.replace(/^www\./, '');
      if (refHost) {
        parts.push(`ref:${refHost}`);
      }
    } catch {
      // ignore invalid referrer
    }
  }

  return parts.length > 0 ? parts.join(' | ').slice(0, 250) : 'direct';
}

function mapOptionIdsToLabels(
  questionId: 'practices' | 'goals' | 'conditions',
  selectedIds: string[]
): string[] {
  const question = DEMAND_SURVEY_QUESTIONS.find((q) => q.id === questionId);
  const labelMap = new Map(question?.options.map((opt) => [opt.id, opt.label]) ?? []);
  labelMap.set(DEMAND_SURVEY_UNSURE_OPTION_ID, DEMAND_SURVEY_UNSURE_OPTION_LABEL);
  return selectedIds
    .map((id) => labelMap.get(id))
    .filter((label): label is string => Boolean(label));
}

export function buildDemandSurveyRecord(
  draft: DemandSurveyDraft,
  meta: {
    responseId: string;
    selectedMaster?: string | null;
    search: string;
    hash?: string;
    pathname?: string;
    referrer: string;
    elapsedMs: number;
    now?: Date;
  }
): DemandSurveyRecord {
  const now = meta.now ?? new Date();

  return {
    responseId: meta.responseId,
    submittedAt: now.toISOString(),
    practices: mapOptionIdsToLabels('practices', draft.practices),
    practicesCustom: draft.practicesCustom.trim(),
    needs: mapOptionIdsToLabels('goals', draft.goals),
    needsCustom: draft.goalsCustom.trim(),
    conditions: mapOptionIdsToLabels('conditions', draft.conditions),
    conditionsCustom: draft.conditionsCustom.trim(),
    comment: draft.comment.trim().slice(0, DEMAND_SURVEY_MAX_COMMENT_LENGTH),
    source: buildTrafficSource({
      selectedMaster: meta.selectedMaster,
      search: meta.search,
      hash: meta.hash,
      pathname: meta.pathname,
      referrer: meta.referrer,
    }),
    surveyVersion: DEMAND_SURVEY_VERSION,
    elapsedMs: Math.max(0, Math.round(meta.elapsedMs)),
    website: draft.website.trim(),
  };
}

export function formatDemandSurveySummaryText(record: DemandSurveyRecord): string {
  const formatLine = (items: string[], custom: string): string => {
    const parts = [...items];
    if (custom.trim()) parts.push(`Свой вариант: ${custom.trim()}`);
    return parts.length > 0 ? parts.join('; ') : 'Пропущено';
  };

  const lines = [
    'Здравствуйте! Прошёл(ла) короткий опрос подбора практик в «Мастерской»:',
    `1. Интересующие направления: ${formatLine(record.practices, record.practicesCustom)}`,
    `2. Потребности: ${formatLine(record.needs, record.needsCustom)}`,
    `3. Условия посещения: ${formatLine(record.conditions, record.conditionsCustom)}`,
  ];

  if (record.comment.trim()) {
    lines.push(`4. Комментарий: ${record.comment.trim()}`);
  }

  return lines.join('\n');
}

export function buildDemandSurveyTelegramUrl(record: DemandSurveyRecord): string {
  return buildTelegramSalesUrl(
    formatDemandSurveySummaryText(record),
    STUDIO_INFO.telegramSalesUrl
  );
}

export const DEFAULT_DEMAND_SURVEY_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbwgfHIe6aZ3doM1qOyxZ0VGkL1AIOJJueuvpplWZlFGYZQPuuEHGrTHLrANgnRdhP3b/exec';

export function getDemandSurveyEndpointUrl(): string {
  const raw = import.meta.env?.VITE_DEMAND_SURVEY_SCRIPT_URL;
  const fromEnv = typeof raw === 'string' ? raw.trim() : '';
  return fromEnv || DEFAULT_DEMAND_SURVEY_SCRIPT_URL;
}

interface GasJsonResponse {
  ok?: boolean;
  saved?: boolean;
  duplicate?: boolean;
  responseId?: string;
  recordedAt?: string;
  rowNumber?: number;
  code?: string;
  error?: string;
}

/**
 * Translates any backend/network failure code into calm, non-technical Russian copy.
 * Never leaks Apps Script internals, env variable names, URLs, or HTTP details to visitors.
 */
export function getFriendlySurveyErrorMessage(code?: string): string {
  switch (code) {
    case 'TOO_FAST':
      return 'Подождите пару секунд и нажмите «Повторить отправку» — ваши ответы сохранены на экране.';
    case 'RATE_LIMITED':
    case 'LOCK_TIMEOUT':
      return 'Сейчас много обращений одновременно. Подождите несколько секунд и нажмите «Повторить отправку» — повторная запись не создаст дубль.';
    case 'TIMEOUT':
      return 'Ответ от сервера не пришёл за 15 секунд. Ваши ответы не потеряны — нажмите «Повторить отправку», чтобы проверить сохранение без создания дубля.';
    case 'EMPTY_ANSWERS':
      return 'Отметьте хотя бы один вариант или напишите комментарий, прежде чем отправлять опрос.';
    case 'SPAM_REJECTED':
      return 'Не удалось проверить отправку формы. Обновите страницу или передайте пожелания администратору в Telegram.';
    case 'INVALID_OPTION':
    case 'UNSUPPORTED_VERSION':
      return 'Обновите страницу и повторите отправку — либо передайте ответы администратору в Telegram.';
    default:
      return 'Не удалось подтвердить сохранение прямо сейчас. Ваши ответы сохранены на экране — попробуйте повторить отправку через пару секунд.';
  }
}

/**
 * Submits anonymous survey record with a strict 15-second AbortController timeout.
 * Confirms success ONLY when JSON explicitly returns { ok: true, saved: true, responseId }
 * matching the submitted responseId. Never simulates saving and never exposes technical errors.
 */
export async function submitDemandSurveyToSheets(
  record: DemandSurveyRecord,
  endpointUrl: string = getDemandSurveyEndpointUrl(),
  fetchImpl: typeof fetch = fetch,
  timeoutMs: number = DEMAND_SURVEY_TIMEOUT_MS
): Promise<DemandSurveySubmitResult> {
  if (!endpointUrl.trim()) {
    return {
      status: 'unconfigured',
      reason:
        'Автоматический приём анонимных ответов временно приостановлен. При желании вы можете передать подборку администратору в Telegram (в этом случае сообщение придёт от вашего аккаунта).',
    };
  }

  if (record.website.trim().length > 0) {
    return {
      status: 'error',
      code: 'SPAM_REJECTED',
      message: getFriendlySurveyErrorMessage('SPAM_REJECTED'),
    };
  }

  if (record.elapsedMs < DEMAND_SURVEY_MIN_ELAPSED_MS) {
    return {
      status: 'error',
      code: 'TOO_FAST',
      message: getFriendlySurveyErrorMessage('TOO_FAST'),
    };
  }

  const controller = new AbortController();
  let timedOut = false;
  const timeoutHandle = globalThis.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetchImpl(endpointUrl, {
      method: 'POST',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'Content-Type': 'text/plain;charset=UTF-8',
      },
      body: JSON.stringify(record),
    });

    if (!response.ok) {
      return {
        status: 'error',
        code: `HTTP_${response.status}`,
        message: getFriendlySurveyErrorMessage('SERVER_ERROR'),
      };
    }

    let payload: GasJsonResponse | null = null;
    try {
      payload = (await response.json()) as GasJsonResponse;
    } catch {
      return {
        status: 'error',
        code: 'INVALID_SERVER_JSON',
        message: getFriendlySurveyErrorMessage('INVALID_SERVER_JSON'),
      };
    }

    if (
      payload?.ok === true &&
      payload?.saved === true &&
      payload?.responseId === record.responseId
    ) {
      return {
        status: 'saved',
        responseId: payload.responseId,
        recordedAt: payload.recordedAt,
        rowNumber: payload.rowNumber,
        alreadySaved: Boolean(payload.duplicate),
      };
    }

    return {
      status: 'error',
      code: payload?.code ?? 'UNCONFIRMED',
      message: getFriendlySurveyErrorMessage(payload?.code),
    };
  } catch (err) {
    const isAbort =
      timedOut || (err instanceof Error && err.name === 'AbortError');
    const code = isAbort ? 'TIMEOUT' : 'NETWORK_ERROR';
    return {
      status: 'error',
      code,
      message: getFriendlySurveyErrorMessage(code),
    };
  } finally {
    globalThis.clearTimeout(timeoutHandle);
  }
}
