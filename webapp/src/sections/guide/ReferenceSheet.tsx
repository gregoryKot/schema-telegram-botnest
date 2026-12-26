import { useMemo } from 'react';
import type { Guide } from '../../../../shared/src/therapy/conceptGraph/guideLoader';
import type { Tr } from '../../../../shared/src/needs/types';
import type { GuideExtraLinks } from '../../components/therapist/guide/useConceptGuide';
import type { GuideEntry } from '../../components/therapist/guide/useGuideStack';
import { NeedGuideSheet } from '../../components/therapist/guide/NeedGuideSheet';
import { ConceptConcernSheet } from '../../components/therapist/concept/ConceptConcernSheet';
import { PhaseGuideSheet } from '../../components/therapist/guide/PhaseGuideSheet';
import { PracticeNoteSheet } from '../../components/therapist/guide/PracticeNoteSheet';
import { buildNeedGuides } from './guideReferenceNeeds';
import { phaseView } from './guideReferencePhases';

interface Props { texts: Guide; tr: Tr; entry: GuideEntry; on: GuideExtraLinks }

/** Листы «Справочника», которых нет в схеме случая: потребность, статья «Запросов», фаза пути и раздел «Для терапевта». Записи нет — листа нет. */
export function ReferenceSheet({ texts, tr, entry: { kind, id }, on }: Props) {
  const need = useMemo(() => (kind === 'need' ? buildNeedGuides(texts, tr).find((n) => n.id === id) : undefined), [texts, tr, kind, id]);
  const phase = useMemo(() => (kind === 'phase' ? phaseView(texts, tr, texts.buildPhaseGuides(tr), id) : null), [texts, tr, kind, id]);
  const note = useMemo(() => (kind === 'note' ? texts.practiceNotes(tr).find((n) => n.id === id) : undefined), [texts, tr, kind, id]);
  if (need) return <NeedGuideSheet need={need} onOpenSchema={on.onOpenSchema} onPlan={on.onPlan} onClose={on.onClose} />;
  if (phase) {
    return (
      <PhaseGuideSheet
        view={phase} onOpenMode={on.onOpenMode} onOpenTechnique={on.onOpenTechnique} onOpenNote={(noteId) => on.onOpenNote?.(noteId)}
        onPlan={on.onPlan} onOpenPhase={on.onOpenPhase} onClose={on.onClose}
      />
    );
  }
  if (note) return <PracticeNoteSheet note={note} onPlan={on.onPlan} onClose={on.onClose} />;
  return kind === 'concern' ? <ConceptConcernSheet texts={texts} id={id} guide={on} onPlan={on.onPlan} onClose={on.onClose} /> : null;
}
