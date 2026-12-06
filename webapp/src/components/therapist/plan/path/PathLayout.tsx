import { useMemo, useState } from 'react';
import '../../../../styles/therapist-path.css';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { phaseDraftsFromTemplate } from '../../../../../../shared/src/therapy/path/pathPlan';
import { buildPathTemplates } from '../../../../../../shared/src/therapy/path/templates';
import { useTr } from '../../../../utils/addressForm';
import { Skeleton } from '../../../Skeleton';
import { BlankSection } from '../../blank/BlankSection';
import type { RenderPlanRow } from '../planRows';
import { PathCreateSheet } from './PathCreateSheet';
import { PathEmpty } from './PathEmpty';
import type { PlanItems } from '../usePlanItems';
import { PathTimeline } from './PathTimeline';
import type { PathState } from './usePath';

interface Props {
  path: PathState;
  plan: PlanItems;
  items: PlanItem[];
  renderRow: RenderPlanRow;
  /** Открыт диалог «Удалить путь» (меню в строке статуса): ошибка показывается в нём, а не под лентой. */
  quietError?: boolean;
}

/** Силуэт раздела «Фазы»: три листа «подпись — название — срок». */
function PathSkeleton() {
  return (
    <BlankSection sign="pattern_steps" title="Фазы">
      <div className="ph-sheets" aria-hidden>
        {[62, 48, 55].map((w) => (
          <div key={w} className="pp-paper tcp-sheet-text ph-sheet-skel"><Skeleton width="50%" height={12} /><Skeleton width={`${w + 20}%`} height={20} /><Skeleton width="35%" height={12} /></div>
        ))}
      </div>
    </BlankSection>
  );
}

/** Раскладка «По фазам» (#1522): лента фаз пути; пути нет — объяснение и «Собрать путь». */
export function PathLayout({ path, plan, items, renderRow, quietError }: Props) {
  const tr = useTr();
  const templates = useMemo(() => buildPathTemplates(tr), [tr]);
  const [creating, setCreating] = useState(false);

  let content;
  if (path.failed) {
    content = (
      <div className="pl-fail" role="alert">
        <span className="tb-error">Путь не загрузился.</span>
        <button type="button" className="ds-btn ds-btn--sm ds-btn--secondary" onClick={path.reload}>Повторить</button>
      </div>
    );
  } else if (path.path === undefined) content = <PathSkeleton />;
  else if (path.path === null) content = <PathEmpty onCreate={() => { path.clearError(); setCreating(true); }} />;
  else content = <PathTimeline path={path} plan={plan} current={path.path} items={items} templates={templates} renderRow={renderRow} />;

  return (
    <>
      {content}
      {path.error && !creating && !quietError && <div className="tb-error" role="alert">{path.error}</div>}
      {creating && (
        <PathCreateSheet
          templates={templates} busy={path.busy} error={path.error}
          onCreate={(d, c) => (c.kind === 'own' ? path.create(d, null, [], c.ownTemplateId) : path.create(d, c.template?.id ?? null, c.template ? phaseDraftsFromTemplate(c.template) : []))}
          onClose={() => setCreating(false)}
        />
      )}
    </>
  );
}
