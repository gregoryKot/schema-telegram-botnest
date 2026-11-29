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

// Открытия листов из «Справочника» — свои события, не concept_guide_* схемы случая.
const REFERENCE_TRACK: GuideOpenTrack = {
  mode: () => api.trackEvent('cabinet_guide_mode_open'),
  schema: () => api.trackEvent('cabinet_guide_schema_open'),
  technique: () => api.trackEvent('cabinet_guide_technique_open'),
};

/**
 * Листы «Справочника»: `open` открывает лист строки списка, `sheets` — открытые листы. Режим, схема и техника —
 * те же листы, что в схеме случая (useConceptGuide), без клиента: без «Дать заданием», отметок и истории;
 * «В план» — с выбором клиентов. Потребность, запрос, фаза (useListSheets) и раздел «Для терапевта» — свои листы.
 * Вкладка «План работы» берёт те же листы для источника пункта: `texts` ещё грузятся — null, `opts` — её события и перезагрузка плана.
 */
export function useReferenceSheets(texts: Guide | null, tr: Tr, client?: GuideMarkClient, opts: { track?: GuideOpenTrack; onAdded?: () => void } = {}) {
  const [noteId, setNoteId] = useState<string | null>(null);
  const note = texts && noteId ? texts.practiceNotes(tr).find((n) => n.id === noteId) : undefined;
  const list = useListSheets(texts, tr);
  // plan и «Про клиента» без клиента: листы дают выбрать клиентов; лист «Для терапевта» — с тем же «Про клиента»
  const guide = useConceptGuide({
    track: opts.track ?? REFERENCE_TRACK, plan: { clientId: client?.id, onAdded: opts.onAdded }, pickClient: !client, client,
    onOpenConcern: (id) => list.open({ kind: 'concern', id, name: '' }),
    over: note && <PracticeNoteSheet note={note} onClose={() => setNoteId(null)} />,
  });
  const openNote = (id: string) => {
    api.trackEvent('cabinet_guide_note_open');
    setNoteId(id);
  };
  const open = (item: ReferenceItem) => {
    if (list.open(item)) return;
    if (item.kind === 'mode') guide.actions.onOpenMode(item.id);
    else if (item.kind === 'schema') guide.actions.onOpenSchema(item.id);
    else if (item.kind === 'technique') guide.actions.onOpenTechnique(item.id);
    else openNote(item.id);
  };
  const sheets = (
    <>
      <GuideMarkContext.Provider value={guide.marking.ctx}>{list.under({ ...guide.actions, onOpenNote: openNote })}</GuideMarkContext.Provider>
      {guide.sheets}
    </>
  );
  return { open, sheets, markCoping: guide.markCoping };
}
