// Общие DTO/типы ответов API — единый источник для фронтендов (webapp, правило
// №3 CLAUDE.md), ре-экспорт из api-модулей. Здесь ТОЛЬКО типы, совпадающие везде;
// расходящиеся остаются локальными (ClientConceptualization в webapp несёт
// modeMapNodes/modeMapEdges — mode-map есть только на сайте).
import type { SessionWorkItem } from './therapy/sessionWork/types';
import type { UserId } from './userId';
import type { UiPrefsPatch } from './prefs/uiPrefsSync';
import type { CopingStyleId } from './schemaTherapy/guide/copingStyles';
export type { UserId };

export interface UserSettings {
  notifyEnabled: boolean;
  notifyLocalHour: number;
  notifyTimezone: string;
  notifyReminderEnabled: boolean;
  notifySummaryEnabled?: boolean; // «Итоги дня»: сводка, вехи, «с возвращением»; нет поля = включены
  adsConsent?: boolean; // отдельное согласие на рекламные рассылки в Telegram; нет поля = нет
  notifyWeeklyRepeatEnabled?: boolean; // «Повторы недели»: раз в неделю — что чаще всего повторялось; нет поля = включены
  notifyFrequency?: number; // 0=каждый день, 1=через день, 2=2×/нед, 3=раз/нед
  notifyQuietStart?: number; // тихие часы: начало (локальный час)
  notifyQuietEnd?: number; // тихие часы: конец; start===end → выключены
  notifyGamified?: boolean; // opt-in игровой режим: серии + «ещё день до вехи»
  notifyPausedUntil?: string | null; // ISO-дата конца паузы; POST null = возобновить
  addressForm?: 'ty' | 'vy' | null; // null = ещё не выбрано → показать выбор
  pairCardDismissed: boolean;
  mySchemaIds: string[];
  myModeIds: string[];
  therapistShareCards: boolean;
  therapistShareProfile: boolean;
  uiPrefs?: UiPrefsPatch | null; // настройки экранов; POST заменяет объект целиком
  notifyReachable?: boolean; // только GET: есть ли куда слать уведомления (=== notifyChannel !== null)
  notifyChannel?: 'push' | 'telegram' | 'max' | null; // только GET: push — подписано хоть одно устройство; иначе telegram, если привязан; иначе max
  telegramLinked?: boolean; // только GET: привязан ли Telegram (подпись тумблера пушей «вместо Telegram»)
}

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  totalDays: number;
  todayDone: boolean;
  weekDots: boolean[];
}

export interface Achievement {
  id: string;
  earned: boolean;
}

export interface UserPractice {
  id: number;
  needId: string;
  text: string;
}

export interface PartnerInfo {
  code: string;
  partnerIndex: number | null;
  partnerTodayDone: boolean;
  partnerName: string | null;
  partnerTelegramId: UserId | null;
  partnerWeekAvgs: (number | null)[];
}

export interface PairsData {
  partners: PartnerInfo[];
  pendingCode: string | null;
  /** Ссылка-приглашение ждущей пары (null — приглашения нет или бот не настроен). */
  pendingUrl?: string | null;
}

export interface PracticePlan {
  id: number;
  needId: string;
  practiceText: string;
  scheduledDate: string;
  reminderUtcHour: number | null;
  done: boolean | null;
}

export interface UserTask {
  id: number;
  assignedBy: UserId | null; // null — своя цель; от терапевта — 'therapist' (его id не отдаётся, Т8)
  type: string;
  text: string;
  targetDays: number | null;
  needId: string | null;
  dueDate: string | null;
  /** Задание взято из справочника: по id клиенту показывается «зачем» (shared/tasks/catalog/taskWhy). */
  catalogId?: string | null;
  done: boolean | null;
  completedAt: string | null;
  createdAt: string;
  doneToday?: boolean;
  progress?: number;
}

export interface TherapyRelationInfo {
  role: 'therapist' | 'client';
  status: string;
  partnerName: string | null;
  therapistChatUrl?: string | null; // клиенту при активной связи — чат с терапевтом; null — нет Telegram
  code: string;
  nextSession: string | null;
  meetingDays?: number[]; // клиенту — для upcomingSession; нет у старого кэша
  conceptSharedAt?: string | null; // клиенту — терапевт показал схему случая («Мой терапевт»)
  pathShown?: boolean; // клиенту — терапевт показал путь терапии («Мой терапевт»)
  asClient?: TherapyRelationInfo; // role 'therapist': собственный терапевт, если он сам чей-то клиент
}

/** Строка GET /api/therapy/former-clients: клиент, отключившийся от терапевта сам (записи — только чтение). */
export interface FormerClient {
  telegramId: UserId; // id клиента, как у активных (TherapyClientSummary.telegramId)
  urlCode: string;
  name: string | null;
  clientAlias: string | null;
  endedAt: string | null; // ISO момент ухода; у связей до появления колонки — null
}

/** Ответ GET /api/therapy/former-clients. */
export interface FormerClientsResponse {
  clients: FormerClient[];
}

export interface TherapistNote {
  id: number;
  therapistId: UserId;
  clientId: UserId;
  date: string;
  text: string;
  work?: SessionWorkItem[]; // «Что делали» (#1330); у старых записей и чужих клиентов поля нет
  planItemIds?: number[]; // отмеченные в записи пункты плана; у старых записей пусто или нет
  createdAt: string;
}

/**
 * Связи одного режима в графической концептуализации (модель режимов):
 * какими схемами режим питается, какая потребность за ним не встретила
 * ответа, откуда он, как проявляется сейчас и что с ним делают в терапии.
 * Хранится массивом в ClientConceptualization.modeLinks (шифруется целиком,
 * как schemaIds/modeIds). Связь режима, убранного из modeIds, не стирается:
 * вернул режим — вернулись и его связи.
 */
export interface ConceptModeLink {
  modeId: string;
  /** Как режим называет сам клиент («Судья», «Маленькая Аня»). */
  alias: string;
  schemaIds: string[];
  /** NeedId из shared/src/needs/types.ts (NEED_ORDER). */
  needIds: string[];
  /** Откуда режим: ранний опыт, чей это голос. */
  origin: string;
  /** Текст на фигуре режима: что говорит критик, чего хочет ребёнок, что делает копинг, на что опирается здоровый режим. */
  manifest: string;
  /** Что делаем с режимом в терапии. */
  strategy: string;
  /** «Делали сегодня» у техник (#995); рабочий журнал терапевта, клиенту не уходит. */
  done?: ConceptTechniqueMark[];
}

/** Отметка «Делали сегодня»: техника из библиотеки подсказок и местный день терапевта (`todayStr()`). */
export interface ConceptTechniqueMark {
  techniqueId: string;
  day: string;
}

/**
 * Схема в графической концептуализации: во что человек верит (убеждение
 * своими словами), как нарушалась потребность (детский опыт, из которого
 * схема выросла) и какие базовые потребности она блокирует (✗ на схеме
 * случая). Хранится массивом в ClientConceptualization.schemaLinks (шифруется
 * целиком, как modeLinks). Связь схемы, убранной из schemaIds, не стирается.
 */
export interface ConceptSchemaLink {
  schemaId: string;
  /** Убеждение схемы: «я верю, что…». */
  belief: string;
  /** Как нарушалась потребность: детский опыт, из которого выросла схема. */
  origin: string;
  /** Какие потребности схема блокирует. NeedId из shared/src/needs/types.ts. */
  needIds: string[];
  /** «Делали сегодня» у техник (#995), как у ConceptModeLink. */
  done?: ConceptTechniqueMark[];
  /** Стили копинга клиента со схемой — «Про клиента» из «Справочника» (#1484); клиент их видит. */
  coping?: CopingStyleId[];
  /** «Как это у него» по стилю — рабочая запись терапевта, клиенту не уходит. */
  copingNotes?: Partial<Record<CopingStyleId, string>>;
}

export interface ConceptSnapshot {
  savedAt: string;
  schemaIds: string[];
  modeIds: string[];
  concernIds?: string[];
  earlyExperience: string | null;
  unmetNeeds: string | null;
  triggers: string | null;
  copingStyles: string | null;
  goals: string | null;
  currentProblems: string | null;
  modeTransitions?: string | null;
  /** Снапшоты до графической концептуализации этого поля не несут. */
  modeLinks?: ConceptModeLink[];
  schemaLinks?: ConceptSchemaLink[];
  /** Поля снимка, которые на сервере не расшифровались (пришли пустыми — это «не прочиталось»). */
  unreadable?: string[];
}

export interface YsqHistoryEntry {
  id: number;
  completedAt: string;
  scores: { id: string; pct5plus: number; avg?: number; active?: boolean }[];
}

export interface ClientData {
  name: string | null;
  mySchemaIds: string[];
  myModeIds: string[];
  ysqCompletedAt: string | null;
  ysqActiveSchemaIds: string[];
  ysqHistory: YsqHistoryEntry[];
  ysqRequestPending?: boolean; // запрос YSQ терапевта ещё не ушёл клиенту (src/therapy/ysq-request.ts)
  childhoodRatings?: Record<string, number>; // «Колесо детства»: needId → 0–10; {} — профиль скрыт
}

export interface Insights {
  weeklyStats: Array<{
    needId: string;
    avg: number | null;
    trend: '↑' | '↓' | '→' | null; // null — мало оценок для тренда
  }>;
  bestDayOfWeek: string | null;
  worstDayOfWeek: string | null;
  totalDays: number;
}
