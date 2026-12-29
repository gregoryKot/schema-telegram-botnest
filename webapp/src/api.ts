// Shared API client for the web app (Authorization: Bearer <token> вместо x-telegram-init-data).
// Типы — единственная копия в shared (правило №3); методы переехали в shared-фабрику, здесь ре-экспорты.
export type { TherapyClientSummary } from '../../shared/src/types';
import type { QuizDto } from '../../shared/src/quiz/quizEngine'; export type { QuizDto } from '../../shared/src/quiz/quizEngine'; import type { ConceptAppendBody, ConceptRemoveBody } from '../../shared/src/therapy/conceptAppend'; import type { ClientSharedConcept } from '../../shared/src/therapy/clientConceptualization'; import type { PlanItem as PlanSourceItem } from '../../shared/src/therapy/plan/planItem';
export type { UserSchemaNote, UserModeNote } from '../../shared/src/notes/types';
import type { ContactChannel } from '../../shared/src/booking/contactChannel'; import type { LeadConsentPayload, PdConsentPayload } from '../../shared/src/booking/leadConsent'; import type { Currency } from '../../shared/src/booking/priceRegion'; import type { PhraseMarkId } from '../../shared/src/phraseCheck/criteria';
import { buildSharedApi, type ApiTransport } from '../../shared/src/api/sharedApi';
import { createRatingApi } from '../../shared/src/api/ratingApi';
import { createFormerClientsApi } from '../../shared/src/therapy/formerClientsApi'; import { createFormerTaskApi } from '../../shared/src/api/formerTaskApi'; import { createPracticeSessionsApi } from '../../shared/src/api/practiceSessionsApi'; import { createPlanApi } from '../../shared/src/therapy/plan/planApi'; import { createPlanWorkApi } from '../../shared/src/therapy/plan/planWorkApi'; import { createPathApi } from '../../shared/src/therapy/path/pathApi'; import { createPathTemplatesApi } from '../../shared/src/therapy/path/pathTemplatesApi'; import { createGuideMarksApi } from '../../shared/src/therapy/guideMarks/guideMarksApi'; import { createFullConceptApi } from '../../shared/src/therapy/fullConcept/fullConceptApi';
import { createEntryApi } from '../../shared/src/api/entryApi';
import { createClientErrorReporter } from '../../shared/src/api/clientErrorReport';
import {
  BASE,
  ApiError,
  fetchWithTimeout,
  authedFetch,
  get,
  post,
  postJson, patchJson, putJson, type SendOptions,
  del,
  setTokenProvider,
  setRefreshHandler,
} from './apiClient';
export { ApiError, setTokenProvider, setRefreshHandler };

// Единственная копия — shared/src/api/clientErrorReport.ts (правило №3).
export const reportClientError = createClientErrorReporter(BASE, 'webapp');

// Ошибку сервера показываем как есть — apiError() (apiClient.ts) уже вытащила
// message из тела; глушим только попытку прочитать тело admin-ответа, не саму
// ошибку (502 от прокси, оборванное соединение — тело может прийти не-JSON).
async function adminApiError(res: Response): Promise<ApiError> {
  let msg = `API error: ${res.status}`;
  try {
    const j = await res.json();
    if (j?.message) msg = typeof j.message === 'string' ? j.message : JSON.stringify(j.message);
  } catch {
    /* тело не распарсилось как JSON — остаётся код статуса */
  }
  return new ApiError(res.status, msg);
}

// Admin booking: ключ — в заголовке x-admin-key (не в URL и логах), мимо
// JWT-транспорта apiClient.ts — свой ключ, свой заголовок, свой 401-путь не нужен.
async function adminReq<T>(method: string, path: string, key: string, body?: unknown): Promise<T> {
  const res = await fetchWithTimeout(`${BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', 'x-admin-key': key },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  if (!res.ok) throw await adminApiError(res);
  if (res.status === 204) return undefined as T;
  return res.json().catch(() => undefined as T);
}

import type {
  BookingSlot, ClientBookingOverview, ClientBookResult,
  SessionOption,
  AvailabilityRule,
  NewAvailabilityRule,
  AdminBooking,
  AdminBookingStatus, AdminCalendar, SlotOverridePatch,
  ArticleSummary,
  Article,
  ArticleDto,
  AuditedPhrase,
  HealthyAdultPhrase,
  ChannelSchedule,
  ChannelScheduleView,
  HealthyAdultPoolStatus,
  PhraseIssue,
  SiteContent,
  UserId,
  TherapistCustomMode,
  ModeMapKind,
  ModeMapMeta,
  ModeMapFull,
  ClientConceptualization,
  BeliefCheckEntry,
  LetterEntry,
  FlashcardEntry,
  PhraseCheckEntry,
  SelfAnswerEntry,
  HardDayPlan,
} from './api.types';
export type {
  UserId,
  UserSettings,
  StreakData,
  Achievement,
  BookingSlot, ClientBookingView, ClientBookingOverview, ClientBookResult,
  SessionOption,
  AvailabilityRule,
  NewAvailabilityRule,
  AdminBooking,
  AdminBookingStatus, AdminCalendar, AdminCalendarDay, AdminCalendarCell,
  ArticleSummary,
  Article,
  ArticleDto,
  AuditedPhrase,
  HealthyAdultPhrase,
  ChannelSchedule,
  ChannelScheduleView,
  HealthyAdultPoolStatus,
  PhraseIssue, AdminCalendarCellState, SlotOverrideKind, SlotOverrideItem, SlotOverridePatch,
  SiteContent,
  UserPractice,
  PartnerInfo,
  PairsData,
  PracticePlan,
  UserTask,
  TherapyRelationInfo,
  TherapistNote,
  ConceptSnapshot,
  TherapistCustomMode,
  ModeMapNode,
  EdgeType,
  LineStyle,
  ModeMapEdge,
  ModeMapKind,
  ModeMapMeta,
  ModeMapFull,
  ClientConceptualization,
  YsqHistoryEntry,
  ClientData,
  BeliefCheckEntry,
  LetterEntry,
  FlashcardEntry,
  PhraseCheckEntry,
  SelfAnswerEntry,
  HardDayPlan,
  Insights,
} from './api.types';

// Единый транспорт: общие методы приезжают из shared-фабрики (правило №3).
const transport: ApiTransport = { get, post, postJson, del };

// Оффлайн-надёжность оценки — shared/src/api/ratingApi.ts (единая реализация для обоих фронтендов, правило №3); `api.trackEvent` внутри — лениво (TDZ: `api` определится ниже, замыкание исполнится позже).
// authedFetch (не голый fetchWithTimeout) — оценка теперь тоже переживает 401 (пункт 4 диагностики 2026-08-21), а не только сеть/5xx.
const ratingApi = createRatingApi((path, init) => authedFetch(path, init), (name, meta) => api.trackEvent(name, meta), reportClientError);

export const api = {
  ...buildSharedApi(transport),
  ...ratingApi,
  // Быстрые практики «Здесь и сейчас» — тоже общие (правило №3).
  ...createPracticeSessionsApi(transport), ...createFormerTaskApi(transport), ...createFormerClientsApi(transport), ...createPlanApi({ ...transport, patchJson }), ...createPlanWorkApi(transport), ...createPathApi({ ...transport, patchJson }), ...createPathTemplatesApi(transport), ...createGuideMarksApi({ ...transport, putJson }), ...createFullConceptApi({ get, putJson }), // план (#1337), путь (#1522), «Про клиента» (#1484)
  ...createEntryApi(transport), // запись по id для «Моего пути», страницы «Записей»
  // Публичные вызовы БЕЗ auth (лид-магнит): контент тестов из quiz-registry и анонимная аналитика (userId = null).
  getQuizzes: (form?: 'ty' | 'vy') => get<{ quizzes: QuizDto[] }>(`/api/quizzes${form === 'vy' ? '?form=vy' : ''}`),
  getConceptualization: (clientId: UserId, opts?: { fresh?: boolean }) => get<ClientConceptualization | null>(`/api/therapy/conceptualization/${clientId}`, opts), // ↓ колесо потребностей целиком (replace), правит холст
  saveConceptNeeds: (clientId: UserId, needLinks: import('../../shared/src/therapy/conceptGraph/needLinks').ConceptNeedLink[], opts?: SendOptions) => postJson<ClientConceptualization>(`/api/therapy/conceptualization/${clientId}/needs`, { needLinks }, opts),
  saveConceptualization: (clientId: UserId, body: Partial<Omit<ClientConceptualization, 'id' | 'history' | 'updatedAt'>> | import('../../shared/src/therapy/conceptGraph/conceptPatch').ConceptPatchRequest, opts?: SendOptions) => postJson<ClientConceptualization>(`/api/therapy/conceptualization/${clientId}`, body, opts), // патч с версией строки — 409, если её изменили
  appendConceptualization: (clientId: UserId, body: ConceptAppendBody, opts?: SendOptions) => postJson<ClientConceptualization>(`/api/therapy/conceptualization/${clientId}/append`, body, opts), removeFromConceptualization: (clientId: UserId, body: ConceptRemoveBody) => postJson<ClientConceptualization>(`/api/therapy/conceptualization/${clientId}/remove`, body), // холст дописывает: сервер объединяет, не удаляет; remove — «Убрать» в справочнике
  shareConceptualization: (clientId: UserId, shared: boolean) => patchJson<{ sharedWithClientAt: string | null }>(`/api/therapy/conceptualization/${clientId}/share`, { shared }), // тумблер «Показать клиенту»
  getConceptIndex: () => get<{ clients: { urlCode: string; modeIds: string[]; schemaIds: string[]; concernIds: string[]; planSources?: Pick<PlanSourceItem, 'sourceAddress' | 'source'>[] }[]; titles?: { urlCode: string; kind: 'plan' | 'task' | 'map'; id: number; title: string }[] }>('/api/therapy/concept-index'), // режимы, схемы, запросы случая и источники пунктов плана по клиентам терапевта (Справочник); заголовки пунктов, заданий, карт (⌘K)
  getMyConcept: () => get<ClientSharedConcept>('/api/therapy/my-concept'), // схема случая клиента; не показана — 404
  getTherapyClientHistory: (clientId: UserId) => get<{ date: string; index: number | null; ratings: Record<string, number> }[]>(`/api/therapy/client-history/${clientId}`),
  // Случайная фраза Здорового Взрослого для карточки шаринга в мини-аппе (PhraseShareCard.tsx); на сайте карточку убрали вместе с главной (#872), метод остался для паритета, правило №16.
  getHealthyPhrase:     () => get<{ text: string | null }>('/api/healthy-phrase'),
  getPhraseChecks:      () => get<PhraseCheckEntry[]>('/api/phrase-checks'),
  getPhraseCheck:       (id: number) => get<PhraseCheckEntry>(`/api/phrase-checks/${id}`),
  createPhraseCheck:    (body: { phrase: string; marks: PhraseMarkId[]; rewrite?: string; inWarmWords?: boolean }) => post('/api/phrase-checks', body),
  updatePhraseCheck:    (id: number, rewrite: string) => patchJson<{ id: number; rewrite: string | null }>(`/api/phrase-checks/${id}`, { rewrite }),
  deletePhraseCheck:    (id: number) => del(`/api/phrase-checks/${id}`),
  getSelfAnswers:       () => get<SelfAnswerEntry[]>('/api/self-answers'),
  createSelfAnswer:     (body: { text: string; modeId?: string }) => post('/api/self-answers', body),
  deleteSelfAnswer:     (id: number) => del(`/api/self-answers/${id}`),
  getHardDayPlan:       () => get<HardDayPlan | null>('/api/hard-day-plan'),
  saveHardDayPlan:      (body: { phrase: string; actions: string[] }) => post('/api/hard-day-plan', body),
  deleteHardDayPlan:    () => del('/api/hard-day-plan'),
  getBeliefChecks:      () => get<BeliefCheckEntry[]>('/api/belief-checks'),
  getBeliefCheck:       (id: number) => get<BeliefCheckEntry>(`/api/belief-checks/${id}`), // «Мой путь»: запись по id
  createBeliefCheck:    (body: { belief: string; evidenceFor: string[]; evidenceAgainst: string[]; reframe?: string }) => post('/api/belief-checks', body),
  deleteBeliefCheck:    (id: number) => del(`/api/belief-checks/${id}`),
  getLetters:           () => get<LetterEntry[]>('/api/letters'),
  getLetter:            (id: number) => get<LetterEntry>(`/api/letters/${id}`),
  createLetter:         (text: string) => postJson<LetterEntry>('/api/letters', { text }),
  updateLetter:         (id: number, text: string) => patchJson<LetterEntry>(`/api/letters/${id}`, { text }),
  deleteLetter:         (id: number) => del(`/api/letters/${id}`),
  getSafePlace:         () => get<{ description: string; updatedAt: string } | null>('/api/safe-place'),
  saveSafePlace:        (description: string) => post('/api/safe-place', { description }),
  deleteSafePlace:      () => del('/api/safe-place'),
  getFlashcards:        () => get<FlashcardEntry[]>('/api/flashcards'),
  getFlashcardsCount:   () => get<{ count: number }>('/api/flashcards/count'), // квадрат «Мне плохо»: число без самих карточек
  getFlashcard:         (id: number) => get<FlashcardEntry>(`/api/flashcards/${id}`),
  createFlashcard:      (body: { modeId: string; needId: string; reflection?: string; action?: string }) => post('/api/flashcards', body),
  deleteFlashcard:      (id: number) => del(`/api/flashcards/${id}`),
  getClientDiary:       (clientId: UserId) => get<{ type: 'schema' | 'mode' | 'gratitude'; date: string; schemaIds?: string[]; modeId?: string; excerpt: string }[]>(`/api/therapy/client/${clientId}/diary`),
  submitBooking:        (body: { name: string; contact: string; message?: string; source?: string; channel?: ContactChannel } & LeadConsentPayload) => postJson<{ ok: true }>('/api/booking', body),
  // Slot-based booking
  getBookingOptions:    () => get<SessionOption[]>('/api/booking/options'),
  getSlots:             (from?: string, to?: string) => {
    const q = new URLSearchParams();
    if (from) q.set('from', from);
    if (to) q.set('to', to);
    const qs = q.toString();
    return get<BookingSlot[]>(`/api/booking/slots${qs ? `?${qs}` : ''}`);
  },
  bookSlot:             (body: { startsAt: string; durationMin?: number; type?: 'INTRO_15' | 'SESSION_50'; clientName: string; clientContact: string; message?: string; returning?: boolean; acceptedOffer?: boolean; website?: string; source?: string; clientTimeZone?: string; clientChannel?: ContactChannel; currency?: Currency } & PdConsentPayload) =>
    postJson<{ id: number; cancelToken: string; heldUntil: string | null; status: string; paymentUrl?: string | null; eventDurationMin: number }>('/api/booking/book', body),
  getBookingByToken:    (token: string) => get<{ status: string; paid: boolean; type: 'INTRO_15' | 'SESSION_50'; startsAt: string; endsAt: string; durationMin: number }>(`/api/booking/by-token/${token}`),
  cancelBooking:        (token: string) => postJson<{ ok: true }>(`/api/booking/cancel/${token}`, {}),
  // Запись клиента из приложения (#546): имя, контакт и оферту сервер берёт из аккаунта и действия.
  getClientBooking:     () => get<ClientBookingOverview>('/api/client-booking'),
  clientBook:           (body: { startsAt: string; durationMin?: number; clientTimeZone?: string; currency?: Currency } & PdConsentPayload) => postJson<ClientBookResult>('/api/client-booking/book', body),
  donate:               (body: { amount: number; source?: 'app' | 'game'; email?: string; comment?: string; website?: string }) =>
    postJson<{ id: number; paymentUrl: string | null }>('/api/donation', body),
  // Subscription (recurring support)
  getSubscriptionOptions: () => get<{ enabled: boolean; options: { period: 'month' | 'year'; price: number }[] }>('/api/subscription/options'),
  subscribe:            (body: { period: 'month' | 'year'; email?: string; acceptedOffer?: boolean; website?: string }) =>
    postJson<{ id: number; cancelToken: string; paymentUrl: string | null }>('/api/subscription', body),
  getSubscriptionByToken: (token: string) => get<{ status: string; period: string; amount: number; nextChargeAt: string | null }>(`/api/subscription/by-token/${token}`),
  cancelSubscription:   (token: string) => postJson<{ ok: true }>(`/api/subscription/cancel/${token}`, {}),
  // Booking admin — key travels in the x-admin-key header (never in URL/logs)
  adminStatus:       (key: string) => adminReq<AdminBookingStatus>('GET', '/api/booking/admin/status', key),
  adminGetPrices:    (key: string) => adminReq<SessionOption[]>('GET', '/api/booking/admin/prices', key),
  adminSetPrice:     (key: string, type: 'INTRO_15' | 'SESSION_50', amount: number, currency?: Currency) => adminReq<{ ok: true }>('PATCH', '/api/booking/admin/price', key, currency ? { type, amount, currency } : { type, amount }),
  adminGetSubPrices: (key: string) => adminReq<{ period: 'month' | 'year'; price: number }[]>('GET', '/api/booking/admin/sub-prices', key),
  adminSetSubPrice:  (key: string, period: 'month' | 'year', amount: number) => adminReq<{ ok: true }>('PATCH', '/api/booking/admin/sub-price', key, { period, amount }),
  adminListRules:    (key: string) => adminReq<AvailabilityRule[]>('GET', '/api/booking/admin/rules', key),
  adminCreateRule:   (key: string, rule: NewAvailabilityRule) => adminReq<AvailabilityRule>('POST', '/api/booking/admin/rules', key, rule),
  adminToggleRule:   (key: string, id: number, isActive: boolean) => adminReq<AvailabilityRule>('PATCH', `/api/booking/admin/rules/${id}`, key, { isActive }),
  adminDeleteRule:   (key: string, id: number) => adminReq<void>('DELETE', `/api/booking/admin/rules/${id}`, key),
  adminGetScheduleTimezone: (key: string) => adminReq<{ timezone: string }>('GET', '/api/booking/admin/schedule-timezone', key),
  adminSetScheduleTimezone: (key: string, timezone: string) => adminReq<{ timezone: string; rules: AvailabilityRule[] }>('PUT', '/api/booking/admin/schedule-timezone', key, { timezone }),
  adminGetSlotStep:  (key: string) => adminReq<{ stepMin: number }>('GET', '/api/booking/admin/slot-step', key),
  adminSetSlotStep:  (key: string, stepMin: number) => adminReq<{ stepMin: number }>('PUT', '/api/booking/admin/slot-step', key, { stepMin }),
  adminListBookings: (key: string, filter: 'upcoming' | 'past' | 'cancelled' | 'all' = 'upcoming') => adminReq<AdminBooking[]>('GET', `/api/booking/admin/list?filter=${filter}`, key),
  adminConfirm:      (key: string, id: number) => adminReq<{ ok: true }>('POST', `/api/booking/admin/confirm/${id}`, key),
  adminCancel:       (key: string, id: number) => adminReq<{ ok: true }>('POST', `/api/booking/admin/cancel/${id}`, key), // в любой срок, без 24 ч клиента
  adminCalendar:     (key: string, from: string, to: string) => adminReq<AdminCalendar>('GET', `/api/booking/admin/calendar?from=${from}&to=${to}`, key),
  adminSetOverrides: (key: string, patch: SlotOverridePatch) => adminReq<{ ok: true }>('POST', '/api/booking/admin/calendar/overrides', key, patch),
  // Articles
  listArticles:      () => get<ArticleSummary[]>('/api/articles'),
  getArticle:        (slug: string) => get<Article>(`/api/articles/${slug}`),
  adminListArticles: (key: string) => adminReq<Article[]>('GET', '/api/articles/admin/list', key),
  adminCreateArticle: (key: string, dto: ArticleDto) => adminReq<Article>('POST', '/api/articles/admin', key, dto),
  adminUpdateArticle: (key: string, id: number, dto: Partial<ArticleDto>) => adminReq<Article>('PATCH', `/api/articles/admin/${id}`, key, dto),
  adminDeleteArticle: (key: string, id: number) => adminReq<void>('DELETE', `/api/articles/admin/${id}`, key),
  // Site content (hero photo)
  getSiteContent:    () => get<SiteContent>('/api/site-content'),
  adminSetHeroPhoto: (key: string, dataUri: string) => adminReq<{ ok: true }>('PATCH', '/api/site-content/admin/hero-photo', key, { dataUri }),
  // Healthy-adult channel phrases
  adminListPhrases:  (key: string) => adminReq<HealthyAdultPhrase[]>('GET', '/api/healthy-adult/admin/list', key),
  adminCreatePhrase: (key: string, text: string) => adminReq<HealthyAdultPhrase>('POST', '/api/healthy-adult/admin', key, { text }),
  adminUpdatePhrase: (key: string, id: number, patch: { text?: string; enabled?: boolean }) => adminReq<HealthyAdultPhrase>('PATCH', `/api/healthy-adult/admin/${id}`, key, patch),
  adminDeletePhrase: (key: string, id: number) => adminReq<void>('DELETE', `/api/healthy-adult/admin/${id}`, key),
  adminTestPhrasePost: (key: string) => adminReq<{ ok: boolean; message: string }>('POST', '/api/healthy-adult/admin/test-post', key, {}),
  adminImportPhrases: (key: string, text: string) => adminReq<{ created: HealthyAdultPhrase[]; message: string }>('POST', '/api/healthy-adult/admin/import', key, { text }),
  adminPhrasePoolStatus: (key: string) => adminReq<HealthyAdultPoolStatus>('GET', '/api/healthy-adult/admin/pool-status', key),
  adminCheckPhrase:  (key: string, text: string) => adminReq<{ issues: PhraseIssue[] }>('POST', '/api/healthy-adult/admin/check', key, { text }),
  adminGetSchedule:  (key: string) => adminReq<ChannelScheduleView>('GET', '/api/healthy-adult/admin/schedule', key),
  adminPutSchedule:  (key: string, body: ChannelSchedule) => adminReq<ChannelScheduleView>('PUT', '/api/healthy-adult/admin/schedule', key, body),
  adminAuditPhrases: (key: string) => adminReq<AuditedPhrase[]>('GET', '/api/healthy-adult/admin/audit', key),
  // Therapist custom modes
  listCustomModes:   ()                               => get<TherapistCustomMode[]>('/api/therapy/custom-modes'),
  createCustomMode:  (body: { name: string; emoji?: string; nodeType?: string }) => postJson<TherapistCustomMode>('/api/therapy/custom-modes', body),
  deleteCustomMode:  (id: number)                    => del(`/api/therapy/custom-modes/${id}`),
  // Mode Maps
  listModeMaps:   (clientId: UserId) => get<(ModeMapMeta & { nodeCount: number })[]>(`/api/therapy/mode-maps/${clientId}`),
  getModeMap:     (mapId: number)    => get<ModeMapFull>(`/api/therapy/mode-maps/map/${mapId}`),
  createModeMap:  (clientId: UserId, title: string, kind: ModeMapKind = 'problem') => postJson<ModeMapFull>(`/api/therapy/mode-maps/${clientId}`, { title, kind }),
  updateModeMap:  (mapId: number, body: Partial<Pick<ModeMapFull, 'title' | 'nodes' | 'edges'>>, opts?: SendOptions) => patchJson<ModeMapFull>(`/api/therapy/mode-maps/map/${mapId}`, body, opts),
  deleteModeMap:  (mapId: number) => del(`/api/therapy/mode-maps/map/${mapId}`),
  // Client read-only view of their own maps
  listMyModeMaps: () => get<ModeMapMeta[]>('/api/therapy/my-mode-maps'),
  getMyModeMap:   (mapId: number) => get<ModeMapFull & { needRatings?: unknown }>(`/api/therapy/my-mode-maps/${mapId}`),
};
