// Пункты «Плана работы» для ответов «план» и «что сделано»: в ответ не копируются.
// Пока поле пустое, документ и PDF показывают их сами.
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import type { FcWork } from '../../../../../../shared/src/therapy/fullConcept/types';

export type DoneKey = Extract<keyof FcWork, `done${string}`>;
export const DONE_FIELDS: { key: DoneKey; label: string; rubrics: PlanItem['rubric'][] }[] = [
  { key: 'doneCognitive', label: 'Когнитивная работа', rubrics: ['cognitive'] },
  { key: 'doneExperiential', label: 'Эмпирическая работа', rubrics: ['experiential'] },
  { key: 'doneBehavioral', label: 'Поведенческая работа', rubrics: ['behavioral', 'between'] },
  { key: 'doneRelationship', label: 'Репарентинг и отношения', rubrics: ['relationship'] },
  { key: 'doneOther', label: 'Другие методы', rubrics: ['safety', 'session', 'custom'] },
];

export const donePlan = (plan: readonly PlanItem[], rubrics: PlanItem['rubric'][]) =>
  plan.filter((p) => p.status === 'done' && rubrics.includes(p.rubric)).map((p) => p.text);
export const openPlan = (plan: readonly PlanItem[]) =>
  plan.filter((p) => p.status === 'active' || p.status === 'planned').map((p) => p.text);
