import type { PlanItemPatch } from './therapy-plan.service';

/**
 * `updatedAt` сделанного пункта — когда его отметили: по нему лист сессии решает, что уже ушло.
 * Правка без смены статуса эту дату не двигает.
 */
export function keepDoneDate(
  item: { status: string; updatedAt: Date },
  patch: PlanItemPatch,
): { updatedAt?: Date } {
  const same = patch.status === undefined || patch.status === item.status;
  return item.status === 'done' && same ? { updatedAt: item.updatedAt } : {};
}
