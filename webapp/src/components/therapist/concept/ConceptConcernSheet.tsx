import { useMemo } from 'react';
import { useTr } from '../../../utils/addressForm';
import type { Guide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import type { TechniqueId } from '../../../../../shared/src/schemaTherapy/guide';
import type { ConceptGuideActions } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide';
import { ConcernGuideSheet } from '../guide/ConcernGuideSheet';
import type { PlanFn } from '../guide/guidePlanAction';

/** Лист статьи «Запросы» в «Концептуализации» и «Справочнике»: переходы — через листы useConceptGuide; заметки «Для терапевта» без `onOpenNote` — названиями. */
export function ConceptConcernSheet({ texts, id, guide, onPlan, onClose }: {
  onPlan?: PlanFn; texts: Guide; id: string; onClose: () => void;
  guide: Pick<ConceptGuideActions, 'onOpenMode' | 'onOpenSchema' | 'onOpenNote'> & { onOpenTechnique: (id: TechniqueId) => void };
}) {
  const tr = useTr();
  const concern = useMemo(() => texts.buildConcernGuides(tr).find((c) => c.id === id), [texts, tr, id]);
  const techniques = useMemo(() => (concern?.techniques ?? []).flatMap((t) => texts.techniqueGuide(tr, t) ?? []), [texts, tr, concern]);
  if (!concern) return null;
  return (
    <ConcernGuideSheet
      concern={concern} techniques={techniques} notes={texts.noteBacklinks(tr, 'concern', concern.id)} onClose={onClose} onPlan={onPlan}
      onOpenMode={guide.onOpenMode} onOpenSchema={guide.onOpenSchema} onOpenTechnique={guide.onOpenTechnique} onOpenNote={guide.onOpenNote}
    />
  );
}
