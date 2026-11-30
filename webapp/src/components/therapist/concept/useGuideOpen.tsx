import { useState, type ReactNode } from 'react';
import { useGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import type { GuideClientContextFrom } from '../../../../../shared/src/share/analyticsCabinetGuide';
import type { ConceptGuideActions } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide';
import { useGuideClient } from '../guide/guideClientContext';
import { GuideForClientSheet } from '../guide/marks/GuideForClientSheet';
import type { PlanFn } from '../guide/guidePlanAction';
import { ConceptConcernSheet } from './ConceptConcernSheet';
import { trackGuideOpen } from './conceptGuideRows';

export type GuideOpenKind = 'mode' | 'schema' | 'concern';

/**
 * Открытие записей справочника из концептуализации клиента: режим и схема — лист guide, запрос — свой лист (или
 * onOpenConcern вызвавшего), «весь справочник» — лист для клиента; каждое шлёт guide_client_context_open. `sheets` — монтировать рядом.
 */
export function useGuideOpen(
  guide: Pick<ConceptGuideActions, 'onOpenMode' | 'onOpenSchema' | 'onOpenTechnique'>,
  { from = 'concept', onPlan, onOpenConcern }: { from?: GuideClientContextFrom; onPlan?: PlanFn; onOpenConcern?: (id: string) => void },
): { open: (kind: GuideOpenKind, id: string) => void; openAll: () => void; sheets: ReactNode } {
  const ctx = useGuideClient();
  const texts = useGuide();
  const [all, setAll] = useState(false);
  const [concernId, setConcernId] = useState<string | null>(null);
  const open = (kind: GuideOpenKind, id: string) => {
    trackGuideOpen(from, kind);
    if (kind === 'mode') guide.onOpenMode(id);
    else if (kind === 'schema') guide.onOpenSchema(id);
    else if (onOpenConcern) onOpenConcern(id);
    else setConcernId(id);
  };
  const openAll = () => {
    trackGuideOpen(from, 'all');
    setAll(true);
  };
  const sheets = (
    <>
      {texts && concernId && <ConceptConcernSheet texts={texts} id={concernId} guide={guide} onPlan={onPlan} onClose={() => setConcernId(null)} />}
      {ctx && all && <GuideForClientSheet client={ctx.client} onClose={() => setAll(false)} />}
    </>
  );
  return { open, openAll, sheets };
}
