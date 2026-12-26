import type { PlanItem, PlanStatus } from '../../../../../shared/src/therapy/plan/planItem';

// Чистая модель пункта плана (#1337): подписи статусов, задание, текст.

export const PLAN_STATUS_LABEL: Record<PlanStatus, string> = {
  planned: 'намечено',
  active: 'в работе',
  done: 'сделано',
  postponed: 'отложено',
  dropped: 'не нужно',
};

/** Подпись статуса; неизвестный статус читается как «намечено». */
export function statusLabel(status: string): string {
  return PLAN_STATUS_LABEL[status as PlanStatus] ?? PLAN_STATUS_LABEL.planned;
}

/** Фаза в меню «В фазу…». */
export interface PhaseOption { id: number; name: string }

/** «Дать заданием» — только у пункта «Между сессиями», который заданием ещё не выдан. */
export function canAssign(item: Pick<PlanItem, 'rubric' | 'taskId'>): boolean {
  return item.rubric === 'between' && item.taskId == null;
}

/** Метка выданного пункта: сделано ли задание клиентом; не выдан — null. Статус пункта сама не меняет: закрывает терапевт. */
export function taskBadgeText(item: Pick<PlanItem, 'taskId' | 'taskDone'>): string | null {
  if (item.taskId == null) return null;
  if (item.taskDone === true) return 'выдано заданием · выполнено';
  if (item.taskDone === false) return 'выдано заданием · не вышло';
  return 'выдано заданием';
}

/** Текст пункта к сохранению: без краёв; пустой — null (не сохраняется). */
export function cleanText(text: string): string | null {
  const t = text.trim();
  return t ? t : null;
}
