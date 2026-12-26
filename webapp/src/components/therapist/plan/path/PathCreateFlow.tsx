import { useMemo } from 'react';
import { phaseDraftsFromTemplate } from '../../../../../../shared/src/therapy/path/pathPlan';
import { buildPathTemplates } from '../../../../../../shared/src/therapy/path/templates';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { todayStr } from '../../../../../../shared/src/utils/format';
import { useTr } from '../../../../utils/addressForm';
import { PathCreateSheet } from './PathCreateSheet';
import { pathStart } from './pathStart';
import type { PathState } from './usePath';

interface Props {
  path: PathState;
  items: readonly PlanItem[];
  titleOf: (address: string) => string | null;
  inTherapy: boolean;
  /** Путь заменён: план перечитывается. */
  onBuilt: () => void;
  onClose: () => void;
}

/** «Другой путь или дата»: лист с шаблонами; собранный путь заменяется вместе с нетронутыми делами сборки. */
export function PathCreateFlow({ path, items, titleOf, inTherapy, onBuilt, onClose }: Props) {
  const tr = useTr();
  const templates = useMemo(() => buildPathTemplates(tr), [tr]);
  // Дела прежней сборки уйдут вместе с путём — они не мешают предложить те же.
  const kept = items.filter((i) => i.createdAt !== path.path?.createdAt || i.updatedAt !== i.createdAt);
  return (
    <PathCreateSheet
      title="Другой путь или дата" inTherapy={inTherapy} templates={templates} busy={path.busy} error={path.error}
      onCreate={async (date, choice, phase) => {
        let ok: boolean;
        if (choice.kind === 'own') {
          const started = date <= todayStr() ? { startPhase: 0 } : {};
          ok = await path.create(date, null, [], choice.ownTemplateId, { ...started, replace: true });
        } else {
          const tpl = choice.template;
          const start = tpl ? pathStart(date, todayStr(), phase, tpl.phases[phase], kept, titleOf) : {};
          ok = await path.create(date, tpl?.id ?? null, tpl ? phaseDraftsFromTemplate(tpl) : [], undefined, { ...start, replace: true });
        }
        if (ok) onBuilt();
        return ok;
      }}
      onClose={onClose}
    />
  );
}
