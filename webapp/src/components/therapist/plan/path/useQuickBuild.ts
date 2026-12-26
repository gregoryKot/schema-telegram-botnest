import { useMemo } from 'react';
import { phaseDraftsFromTemplate } from '../../../../../../shared/src/therapy/path/pathPlan';
import { pathTemplate } from '../../../../../../shared/src/therapy/path/templates';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { todayStr } from '../../../../../../shared/src/utils/format';
import { useTr } from '../../../../utils/addressForm';
import { pathStart } from './pathStart';
import type { PathState } from './usePath';

/** «Собрать путь» в одно нажатие: «Общий путь» с сегодня, первая фаза сразу идёт, дела стоят на сессию. */
export function useQuickBuild(path: PathState, items: readonly PlanItem[], onBuilt: () => void) {
  const tr = useTr();
  const general = useMemo(() => pathTemplate(tr, 'general'), [tr]);
  return async () => {
    if (!general) return;
    const today = todayStr();
    const start = pathStart(today, today, 0, general.phases[0], items, () => null);
    if (await path.create(today, general.id, phaseDraftsFromTemplate(general), undefined, start, true)) onBuilt();
  };
}
