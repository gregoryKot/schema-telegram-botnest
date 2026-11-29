import {
  FIRST_TOUR_ACTIONS,
  FIRST_TOUR_MAX_STEP,
} from '../analytics/first-tour.constants';

const TOUR_ACTION_SET = new Set<string>(FIRST_TOUR_ACTIONS);

// Санитизация meta для first_tour: { action } из allow-list, целый step в
// 1..FIRST_TOUR_MAX_STEP и булев auto; иначе meta отбрасывается целиком.
export function sanitizeFirstTourMeta(
  meta: Record<string, unknown>,
): Record<string, unknown> | undefined {
  const { action, step } = meta;
  if (typeof action !== 'string' || !TOUR_ACTION_SET.has(action))
    return undefined;
  if (typeof step !== 'number' || !Number.isInteger(step)) return undefined;
  if (step < 1 || step > FIRST_TOUR_MAX_STEP) return undefined;
  return { action, step, auto: meta.auto === true };
}
