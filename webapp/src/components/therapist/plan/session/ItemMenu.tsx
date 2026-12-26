import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { canAssign } from '../planModel';
import { RowMoreMenu } from '../RowMoreMenu';
import type { PlanDeps } from './planDeps';

/** «···» пункта с действиями вкладки: правка, перенос в фазу, задание, удаление. */
export function ItemMenu({ item, deps, onEdit }: { item: PlanItem; deps: PlanDeps; onEdit: () => void }) {
  const { plan } = deps;
  return (
    <RowMoreMenu
      item={item} busy={plan.busyId !== null} onEdit={onEdit}
      onDelete={() => { plan.clearError(); deps.onDelete(item); }}
      onAssign={canAssign(item) && plan.pendingLinks[item.id] == null ? () => deps.onAssign(item) : undefined}
      phases={deps.phases.length > 0 ? deps.phases : undefined} onSetPhase={(id) => void plan.setPhase(item, id)}
    />
  );
}
