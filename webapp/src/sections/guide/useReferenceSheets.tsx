import { useState } from 'react';
import { api } from '../../api';
import type { Guide } from '../../../../shared/src/therapy/conceptGraph/guideLoader';
import type { Tr } from '../../../../shared/src/needs/types';
import { useConceptGuide, type GuideOpenTrack } from '../../components/therapist/guide/useConceptGuide';
import { GuideMarkContext } from '../../components/therapist/guide/marks/GuideSectionMark';
import { PracticeNoteSheet } from '../../components/therapist/guide/PracticeNoteSheet';
import type { GuideMarkClient } from '../../components/therapist/guide/marks/useClientGuideMarks';
import type { ReferenceItem } from './guideReferenceModel';
import { useListSheets } from './useListSheets';
import { CABINET_GUIDE_SHEET_EVENTS } from '../../../../shared/src/share/analyticsCabinetGuide';
// Открытия листов из «Справочника» — свои события, не concept_guide_* схемы случая.
const REFERENCE_TRACK: GuideOpenTrack = {
  mode: () => api.trackEvent(CABINET_GUIDE_SHEET_EVENTS.mode),
  schema: () => api.trackEvent(CABINET_GUIDE_SHEET_EVENTS.schema),
  technique: () => api.trackEvent(CABINET_GUIDE_SHEET_EVENTS.technique),
};

/**
 * Листы «Справочника»: `open` открывает лист строки списка, `sheets` — открытые листы. Режим, схема и техника —
 * те же листы, что в схеме случая (useConceptGuide), без клиента, пока он не выбран («У клиентов»): без «Дать заданием» и истории;
 * «В план» — с выбором клиентов. Потребность, запрос, фаза (useListSheets) и раздел «Для терапевта» — свои листы.
 */
export function useReferenceSheets(texts: Guide | null, tr: Tr, client?: GuideMarkClient, opts: { track?: GuideOpenTrack; onAdded?: () => void } = {}) {
  const [noteId, setNoteId] = useState<string | null>(null);
  const note = texts && noteId ? texts.practiceNotes(tr).find((n) => n.id === noteId) : undefined;
  const list = useListSheets(texts, tr);
  const openNote = (id: string) => {
    api.trackEvent(CABINET_GUIDE_SHEET_EVENTS.note);
    setNoteId(id);
  };
  // plan и «Про клиента» без клиента: листы дают выбрать клиентов; лист «Для терапевта» — с тем же «Про клиента»
  const guide = useConceptGuide({
    track: opts.track ?? REFERENCE_TRACK, plan: { clientId: client?.id, onAdded: opts.onAdded }, pickClient: !client, client,
    onOpenConcern: (id) => list.open({ kind: 'concern', id, name: '' }), onOpenNote: openNote,
    over: (onPlan) => note && <PracticeNoteSheet note={note} onPlan={onPlan} onClose={() => setNoteId(null)} />,
  });
  const open = (item: ReferenceItem) => {
    if (list.open(item)) return;
    if (item.kind === 'mode') guide.actions.onOpenMode(item.id);
    else if (item.kind === 'schema') guide.actions.onOpenSchema(item.id);
    else if (item.kind === 'technique') guide.actions.onOpenTechnique(item.id);
    else openNote(item.id);
  };
  const sheets = (
    <>
      <GuideMarkContext.Provider value={guide.marking.ctx}>{list.under({ ...guide.actions, onOpenNote: openNote, onPlan: guide.planFrom })}</GuideMarkContext.Provider>
      {guide.sheets}
    </>
  );
  return { open, sheets, markCoping: guide.markCoping };
}
