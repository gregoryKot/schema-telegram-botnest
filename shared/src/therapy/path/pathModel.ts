// Путь клиента (#1522): фазы терапии со сроками поверх «Плана работы». Форма пути и потолки полей;
// серверный двойник и тест-сверка приезжают вместе с ручками `/api/therapy/path`.

/** Потолки: фаз в пути, недель у фазы, длины названия, цели и заметки. */
export const PATH_PHASES_MAX = 20;
export const PATH_PHASE_WEEKS_MAX = 260;
export const PATH_PHASE_NAME_MAX = 120;
export const PATH_PHASE_GOAL_MAX = 1000;
export const PATH_PHASE_NOTE_MAX = 4000;

export interface PathPhase {
  id: number;
  position: number;
  name: string;
  goal: string | null;
  /** Срок фазы, недель: даты считаются от старта пути (pathPlan.ts). null — срока нет (общий шаблон). */
  weeks: number | null;
  /** id фазы шаблона (критерии перехода, ошибки, рекомендуемое); null — своя фаза. */
  templatePhaseId: string | null;
  /** Календарные дни `YYYY-MM-DD`: когда фазу начали и закончили на деле. */
  startedAt: string | null;
  endedAt: string | null;
  /** Отмеченные критерии перехода: номера пунктов `transition` фазы шаблона. */
  criteriaDone: number[];
  note: string | null;
}

export interface TherapyPath {
  id: number;
  /** Старт пути, календарный день `YYYY-MM-DD`. */
  startDate: string;
  /** id шаблона, из которого путь собран; null — собран с нуля. */
  templateId: string | null;
  /** Клиент видит фазы и «мы здесь» в «Мой терапевт»; по умолчанию — нет. */
  shownToClient: boolean;
  phases: PathPhase[];
  createdAt: string;
  updatedAt: string;
  /** Путь не правили и не вели: «Другой путь или дата» ничего не сотрёт. */
  replaceable: boolean;
}

/** Фаза к созданию: из шаблона или своя. */
export type PathPhaseDraft = Pick<
  PathPhase,
  'name' | 'goal' | 'weeks' | 'templatePhaseId'
>;

/**
 * Путь глазами клиента (GET /api/therapy/my-path): названия фаз по порядку и «мы здесь». Пунктов, статусов,
 * заметок, целей и дат нет — это рабочее терапевта. current — индекс идущей фазы, -1 — ни одна не идёт;
 * week — неделя от старта (до старта — null); weeks — срок пути, если он есть у каждой фазы.
 */
export interface ClientPathView {
  phases: string[];
  current: number;
  week: number | null;
  weeks: number | null;
}
