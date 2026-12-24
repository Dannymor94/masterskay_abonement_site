import { DEMAND_SURVEY_QUESTIONS, STUDIO_INFO } from '../data/studioData';
import { buildTelegramSalesUrl } from './studioLogic';

export const DEMAND_SURVEY_VERSION = 'v1.0';
export const DEMAND_SURVEY_MIN_ELAPSED_MS = 2500;
export const DEMAND_SURVEY_MAX_COMMENT_LENGTH = 1000;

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
    return 'Отметьте хотя бы один вариант или напишите свой ответ.';
  }
  if (draft.comment.trim().length > DEMAND_SURVEY_MAX_COMMENT_LENGTH) {
    return `Свободный комментарий не должен превышать ${DEMAND_SURVEY_MAX_COMMENT_LENGTH} символов.`;
  }
  return null;
}

export function buildTrafficSource(meta: {
  activeMaster: string;
  search: string;
  referrer: string;
}): string {
  const parts: string[] = [];

  try {
    const params = new URLSearchParams(meta.search);
    const utmSource = params.get('utm_source')?.trim();
    const utmMedium = params.get('utm_medium')?.trim();
    const utmCampaign = params.get('utm_campaign')?.trim();
    const urlMaster = (params.get('master') ?? params.get('instructor'))?.trim();

    if (utmSource) {
      const utmLabel = [utmSource, utmMedium, utmCampaign].filter(Boolean).join('/');
      parts.push(`utm:${utmLabel}`);
    }
    if (urlMaster) {
      parts.push(`card:${urlMaster}`);
    } else if (meta.activeMaster) {
      parts.push(`master:${meta.activeMaster}`);
    }
  } catch {
    if (meta.activeMaster) {
      parts.push(`master:${meta.activeMaster}`);
    }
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
  if (!question) return selectedIds;
  const labelMap = new Map(question.options.map((opt) => [opt.id, opt.label]));
  return selectedIds.map((id) => labelMap.get(id) ?? id);
}

export function buildDemandSurveyRecord(
  draft: DemandSurveyDraft,
  meta: {
    responseId: string;
    activeMaster: string;
    search: string;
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
      activeMaster: meta.activeMaster,
      search: meta.search,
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
    return parts.length > 0 ? parts.join('; ') : 'Не указано';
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
 * Submits anonymous survey record to standalone Google Apps Script Web App (/exec)
 * writing exclusively to «Исследование спроса».
 * Confirms success ONLY when JSON explicitly returns { ok: true, saved: true, responseId }
 * (including idempotent retries of an already-saved responseId where duplicate === true).
 */
export async function submitDemandSurveyToSheets(
  record: DemandSurveyRecord,
  endpointUrl: string = getDemandSurveyEndpointUrl(),
  fetchImpl: typeof fetch = fetch
): Promise<DemandSurveySubmitResult> {
  if (!endpointUrl.trim()) {
    return {
      status: 'unconfigured',
      reason:
        'URL веб-приложения Google Apps Script (/exec) ещё не подключён (переменная VITE_DEMAND_SURVEY_SCRIPT_URL не задана).',
    };
  }

  if (record.website.trim().length > 0) {
    return {
      status: 'error',
      code: 'SPAM_REJECTED',
      message: 'Отправка отклонена проверкой защиты от спама.',
    };
  }

  if (record.elapsedMs < DEMAND_SURVEY_MIN_ELAPSED_MS) {
    return {
      status: 'error',
      code: 'TOO_FAST',
      message: 'Подождите пару секунд и нажмите «Отправить ответы» ещё раз.',
    };
  }

  try {
    const response = await fetchImpl(endpointUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=UTF-8',
      },
      body: JSON.stringify(record),
    });

    if (!response.ok) {
      return {
        status: 'error',
        code: `HTTP_${response.status}`,
        message: `Сервер Google Таблиц вернул статус ${response.status}. Ответ не сохранён — попробуйте повторить или отправьте в Telegram.`,
      };
    }

    let payload: GasJsonResponse | null = null;
    try {
      payload = (await response.json()) as GasJsonResponse;
    } catch {
      return {
        status: 'error',
        code: 'INVALID_SERVER_JSON',
        message:
          'Сервер вернул некорректный ответ вместо подтверждения сохранения. Ответ не подтверждён — отправьте его в Telegram.',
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
      code: payload?.code,
      message:
        payload?.error ||
        'Сохранение в лист «Исследование спроса» не подтверждено. Повторите попытку или отправьте ответы в Telegram.',
    };
  } catch {
    return {
      status: 'error',
      code: 'NETWORK_ERROR',
      message:
        'Не удалось связаться с Google Apps Script (проверьте сеть или настройки доступа «Все» при публикации /exec). Ответы не потеряны — их можно отправить в Telegram.',
    };
  }
}
