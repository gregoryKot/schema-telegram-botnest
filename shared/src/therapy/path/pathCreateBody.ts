import type { PathPhaseDraft } from './pathModel';

/** Тело создания пути: фазы из шаблона/пустые или личный шаблон терапевта (сервер сам собирает фазы и пункты плана). */
export type CreatePathBody =
  | { startDate: string; templateId: string | null; phases: PathPhaseDraft[] }
  | { startDate: string; ownTemplateId: number };
