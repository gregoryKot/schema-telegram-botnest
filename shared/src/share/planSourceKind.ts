import type { PlanRubric } from '../therapy/plan/planItem';
import { parseAddress } from '../schemaTherapy/guide/address/addressFormat';

/** Вид записи справочника в событии: вид статьи из адреса, «Для терапевта» — practice. */
export const PLAN_SOURCE_KINDS = [
  'mode',
  'schema',
  'technique',
  'concern',
  'need',
  'phase',
  'practice',
] as const;
export type PlanSourceKind = (typeof PLAN_SOURCE_KINDS)[number];

export function planSourceKind(
  sourceAddress: string | null | undefined,
): PlanSourceKind | null {
  const kind = sourceAddress ? parseAddress(sourceAddress)?.kind : null;
  if (!kind) return null;
  return kind === 'note' ? 'practice' : kind;
}

/** Поля события «пункт добавлен»: рубрика, «из справочника» и вид записи (свой пункт — без вида). */
export function addedMeta(rubric: PlanRubric, sourceAddress?: string | null) {
  const sourceKind = planSourceKind(sourceAddress);
  return {
    rubric,
    fromGuide: sourceKind !== null,
    ...(sourceKind && { sourceKind }),
  };
}
