import { useState, type ReactNode } from 'react';
import { useTr } from '../../../utils/addressForm';
import type { TechniqueId } from '../../../../../shared/src/schemaTherapy/guide';
import { buildNeedGuides } from '../../../sections/guide/guideReferenceNeeds';
import { NeedGuideSheet } from '../guide/NeedGuideSheet';
import { useGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import type { GuideClientContextFrom } from '../../../../../shared/src/share/analyticsCabinetGuide';
import type { ConceptGuideActions } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide';
import type { PlanFn } from '../guide/guidePlanAction';
import { ConceptConcernSheet } from './ConceptConcernSheet';
import { trackGuideOpen } from './conceptGuideRows';

export type GuideOpenKind = 'mode' | 'schema' | 'concern' | 'need' | 'technique';

/**
 * Открытие записей справочника из карточки клиента: режим, схема и техника — лист guide, запрос — свой лист (или
 * onOpenConcern вызвавшего), потребность — свой; каждое шлёт guide_client_context_open. `sheets` — монтировать перед листами guide.
 */
export function useGuideOpen(
  guide: Pick<ConceptGuideActions, 'onOpenMode' | 'onOpenSchema' | 'onOpenTechnique'>,
  { from = 'concept', onPlan, onOpenConcern }: { from?: GuideClientContextFrom; onPlan?: PlanFn; onOpenConcern?: (id: string) => void },
): { open: (kind: GuideOpenKind, id: string) => void; sheets: ReactNode } {
  const texts = useGuide();
  const tr = useTr();
  const [concernId, setConcernId] = useState<string | null>(null);
  const [needId, setNeedId] = useState<string | null>(null);
  const open = (kind: GuideOpenKind, id: string) => {
    trackGuideOpen(from, kind);
    if (kind === 'mode') guide.onOpenMode(id);
    else if (kind === 'schema') guide.onOpenSchema(id);
    else if (kind === 'technique') guide.onOpenTechnique(id as TechniqueId);
    else if (kind === 'need') setNeedId(id);
    else if (onOpenConcern) onOpenConcern(id);
    else setConcernId(id);
  };
  const need = texts && needId ? buildNeedGuides(texts, tr).find((n) => n.id === needId) : undefined;
  const sheets = (
    <>
      {texts && concernId && <ConceptConcernSheet texts={texts} id={concernId} guide={guide} onPlan={onPlan} onClose={() => setConcernId(null)} />}
      {need && <NeedGuideSheet need={need} onOpenSchema={guide.onOpenSchema} onPlan={onPlan} onClose={() => setNeedId(null)} />}
    </>
  );
  return { open, sheets };
}
