import type { Tr } from '../../../../../../shared/src/schemaTherapy/guide/types';
import type { Guide } from '../../../../../../shared/src/therapy/conceptGraph/guideLoader';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import type { PhaseOption } from '../planModel';
import { planSourceLink, type PlanSourceLink } from '../planSource';
import type { PlanItems } from '../usePlanItems';

/** Что нужно строке пункта на листе и в списках: правки, справочник, диалоги вкладки. */
export interface PlanDeps {
  plan: PlanItems;
  texts: Guide | null | undefined;
  tr: Tr;
  openSource: (open: NonNullable<PlanSourceLink['open']>) => void;
  onAssign: (item: PlanItem) => void;
  onDelete: (item: PlanItem) => void;
  /** Пункт из адреса (?item=): подсвечен. */
  focusId: number | null;
  phases: PhaseOption[];
}

/** «›»: лист справочника пункта; открыть нечем — undefined. */
export function openOfAddress({ texts, tr, openSource }: PlanDeps, address: string | undefined) {
  const open = address ? planSourceLink(texts, tr, { sourceAddress: address, source: null })?.open : null;
  return open ? () => openSource(open) : undefined;
}

export function openOfItem({ texts, tr, openSource }: PlanDeps, item: PlanItem) {
  const open = planSourceLink(texts, tr, item)?.open;
  return open ? () => openSource(open) : undefined;
}
