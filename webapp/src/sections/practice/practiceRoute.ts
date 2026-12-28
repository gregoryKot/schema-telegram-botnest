// Переход внутрь «Практик» по адресу: общий поиск (палитра ⌘K) ведёт на /practice с состоянием маршрута
// { practiceOpen } — упражнение библиотеки или «Мои планы». Раздел исполняет цель один раз:
// «Назад» и обновление страницы её не повторяют.
import { EXERCISES, type ExId } from '../../../../shared/src/exercises/exerciseCatalog';
import { planFocusOf, type PlanFocus } from '../../components/plans/planFocus';
import { useRouteStateOnce } from '../../hooks/useRouteStateOnce';

export type PracticeTarget = { kind: 'exercise'; id: ExId } | { kind: 'plans'; focus?: PlanFocus };

export const PRACTICE_PATH = '/practice';

/** Состояние маршрута для navigate(PRACTICE_PATH, { state }). */
export const practiceRouteState = (target: PracticeTarget) => ({ practiceOpen: target });

/** Цель из состояния маршрута; не своя или такого упражнения нет — null. */
export function practiceTargetOf(state: unknown): PracticeTarget | null {
  const s = state as { practiceOpen?: { kind?: unknown; id?: unknown; focus?: unknown } } | null;
  const t = s?.practiceOpen;
  if (t?.kind === 'plans') {
    const focus = planFocusOf(t.focus);
    return focus ? { kind: 'plans', focus } : { kind: 'plans' };
  }
  const ex = t?.kind === 'exercise' ? EXERCISES.find((e) => e.id === t.id) : undefined;
  return ex ? { kind: 'exercise', id: ex.id } : null;
}

interface Open { exercise: (id: ExId) => void; plans: (focus?: PlanFocus) => void }

/** Исполняет цель из состояния маршрута — один раз на переход (useRouteStateOnce). */
export function useRoutePractice(open: Open): void {
  useRouteStateOnce(practiceTargetOf, (t) => {
    if (t.kind === 'plans') open.plans(t.focus);
    else open.exercise(t.id);
  }, (t) => (t.kind === 'plans' ? `plans:${t.focus?.id ?? ''}` : `${t.kind}:${t.id}`));
}
