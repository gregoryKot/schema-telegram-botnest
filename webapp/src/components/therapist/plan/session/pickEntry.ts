import type { SessionPick } from '../../../../../../shared/src/therapy/path/fillSession';
import type { ListEntry } from './PlanListRow';
import type { PlanDeps } from './planDeps';

/** Кандидат на сессию строкой списка с «+ на сессию»; `phaseId` — куда встанет новое дело. */
export function pickEntry(pick: SessionPick, phaseId: number | null, deps: PlanDeps): ListEntry {
  const run = () => void deps.plan.take([pick], phaseId);
  const action = { label: '+ на сессию', run };
  return pick.kind === 'item'
    ? { key: `i${pick.item.id}`, text: pick.item.text, item: pick.item, action }
    : { key: `n${pick.seed.text}`, text: pick.seed.text, address: pick.seed.sourceAddress, action };
}
