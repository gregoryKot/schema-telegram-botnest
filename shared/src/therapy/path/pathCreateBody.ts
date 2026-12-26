import type { PlanRubric } from '../plan/planItem';
import type { PathPhaseDraft } from './pathModel';

/** Первое дело «на сессию», которое сервер создаёт вместе с путём. */
export interface PathSeedItem {
  rubric: PlanRubric;
  text: string;
  sourceAddress?: string;
}

/** Старт фазы, первые дела и замена только что собранного пути — всё одной транзакцией. */
export interface PathStartOptions {
  startPhase?: number;
  items?: PathSeedItem[];
  replace?: boolean;
}

/** Тело создания пути: фазы из шаблона/пустые или личный шаблон терапевта (сервер сам собирает фазы и пункты плана). */
export type CreatePathBody = PathStartOptions &
  (
    | { startDate: string; templateId: string | null; phases: PathPhaseDraft[] }
    | { startDate: string; ownTemplateId: number }
  );
