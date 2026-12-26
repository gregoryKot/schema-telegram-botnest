import type { SessionPick } from '../../../../../../shared/src/therapy/path/fillSession';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { PhaseAddItem } from '../path/PhaseAddItem';
import { PlanListRow } from './PlanListRow';
import { SessionRow } from './SessionRow';
import { SessionSheet } from './SessionSheet';
import { pickEntry } from './pickEntry';
import type { PlanDeps } from './planDeps';

interface Props {
  eyebrow: string;
  deps: PlanDeps;
  items: readonly PlanItem[];
  onSheet: PlanItem[];
  /** Что можно взять в идущей фазе, по порядку. */
  candidates: SessionPick[];
  /** Что предложить на пустом листе. */
  offers: SessionPick[];
  phaseId: number | null;
  /** Заголовок пустого листа, когда взять нечего (вся фаза сделана или путь пройден); null — «Что возьмём?». */
  done: { title: string; lead: string } | null;
}

/** Содержимое главного листа: дела сессии, а без них — предложение, что взять. */
export function BoardSheet({ eyebrow, deps, items, onSheet, candidates, offers, phaseId, done }: Props) {
  const { plan } = deps;
  const active = items.filter((i) => i.status === 'active').length;
  const removeOf = (item: PlanItem) => {
    const next = candidates.find((c) => c.kind !== 'item' || c.item.id !== item.id);
    return next || active > 1 ? () => void plan.swap(item, next, phaseId) : undefined;
  };
  const empty = onSheet.length === 0;
  const finished = empty && offers.length === 0 ? done : null;
  return (
    <SessionSheet eyebrow={eyebrow} title={empty ? finished?.title ?? 'Что возьмём на сессию?' : undefined} lead={finished?.lead}>
      {!empty && (
        <ul className="ps-rows ps-rows--sheet">
          {onSheet.map((item, n) => <SessionRow key={item.id} item={item} deps={deps} big={n === 0} onRemove={removeOf(item)} />)}
        </ul>
      )}
      {offers.length > 0 && (
        <ul className="ps-rows ps-rows--sheet">
          {offers.map((pick) => { const e = pickEntry(pick, phaseId, deps); return <PlanListRow key={e.key} entry={e} deps={deps} />; })}
        </ul>
      )}
      <PhaseAddItem busy={plan.busyId !== null} onAdd={(text) => plan.addToPhase(phaseId, 'custom', text, 'active')} />
    </SessionSheet>
  );
}
