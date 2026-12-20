import { localDate } from '../utils/tz';
import {
  expandRuleForDay,
  weekdayOf,
  type ExpandableRule,
} from './rule-expand';

// «Сервер предлагает ровно этот слот» — проверка брони против сетки правила
// (иначе проходили INTRO_15 на 180 минут и старт мимо сетки). Развёртка — та же
// expandRuleForDay с тем же шагом, что у SlotService.getSlots; дата — по зоне правила.

export interface OfferingRule extends ExpandableRule {
  dayOfWeek: number;
}

/**
 * Правило предлагает слот [startsAt, startsAt+durationMin): длительность —
 * ровно sessionDuration правила, местный день недели совпадает, а startsAt
 * лежит на сетке слотов этого дня.
 */
export function ruleOffersSlot(
  rule: OfferingRule,
  startsAt: Date,
  durationMin: number,
  stepMin: number | null = null,
): boolean {
  if (durationMin !== rule.sessionDuration) return false;
  const dateStr = localDate(rule.timezone, startsAt);
  if (rule.dayOfWeek !== weekdayOf(dateStr)) return false;
  const at = startsAt.getTime();
  return expandRuleForDay(rule, dateStr, stepMin).some(
    (s) => s.startsAt.getTime() === at,
  );
}
