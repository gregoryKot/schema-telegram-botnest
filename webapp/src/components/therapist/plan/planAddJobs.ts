import { api } from '../../../api';
import { trackPlanItemAdded } from '../../../../../shared/src/share/planAnalytics';
import { PLAN_ITEM_TEXT_MAX } from '../../../../../shared/src/limits/textLimits';
import type { PlanRubric } from '../../../../../shared/src/therapy/plan/planItem';
import { cleanText } from './planModel';

export interface PlanAddJob { clientIds: string[]; rubric: PlanRubric; text: string; sourceAddress: string; phaseId?: number }

/** Текст пункта из части справочника: без лишних пробелов, не длиннее предела сервера. */
export const partText = (part: string) => (cleanText(part) ?? '').slice(0, PLAN_ITEM_TEXT_MAX);

/**
 * Отмеченные части → по одному вызову на часть, в порядке листа. Клиенту, у кого такой пункт уже стоит (`has`),
 * он не уходит; часть, нужная всем уже имеющим, пропускается. `done` — клиенты, у которых уже стоят все части;
 * `partial` — только часть.
 */
export function planAddJobs(
  texts: readonly string[], clientIds: readonly string[], has: (id: string, text: string) => boolean,
  base: Omit<PlanAddJob, 'clientIds' | 'text'>,
) {
  const items = texts.map(partText).filter(Boolean);
  const jobs: PlanAddJob[] = [];
  for (const text of items) {
    const fresh = clientIds.filter((id) => !has(id, text));
    if (fresh.length > 0) jobs.push({ ...base, clientIds: fresh, text });
  }
  const twinned = (id: string) => items.filter((t) => has(id, t)).length;
  return {
    jobs,
    done: clientIds.filter((id) => items.length > 0 && twinned(id) === items.length),
    partial: clientIds.filter((id) => twinned(id) > 0 && twinned(id) < items.length),
  };
}

/** Вызовы по очереди; сбой после первого успеха не откатывает добавленное: `onPartial(сколько не добавлено, ошибка)`, id добавленных возвращаются. */
export async function createPlanJobs(jobs: readonly PlanAddJob[], onPartial: (left: number, error: unknown) => void): Promise<number[]> {
  const ids: number[] = [];
  for (const [i, body] of jobs.entries()) {
    try {
      const { items } = await api.createPlanItems(body);
      trackPlanItemAdded(api, body.rubric, body.sourceAddress);
      ids.push(...items.map((it) => it.id));
    } catch (e) {
      if (ids.length === 0) throw e;
      onPartial(jobs.length - i, e);
      return ids;
    }
  }
  return ids;
}
