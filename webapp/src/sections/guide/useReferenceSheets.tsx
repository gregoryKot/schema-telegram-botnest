import { useEffect } from 'react';
import { api } from '../../api';
import type { Guide } from '../../../../shared/src/therapy/conceptGraph/guideLoader';
import type { Tr } from '../../../../shared/src/needs/types';
import { useConceptGuide, type GuideOpenTrack } from '../../components/therapist/guide/useConceptGuide';
import type { GuideMarkClient } from '../../components/therapist/guide/marks/useClientGuideMarks';
import type { ReferenceItem } from './guideReferenceModel';
import { ReferenceSheet } from './ReferenceSheet';
import { CABINET_GUIDE_SHEET_EVENTS } from '../../../../shared/src/share/analyticsCabinetGuide';

const OWN_TRACK: GuideOpenTrack = { need: () => api.trackEvent(CABINET_GUIDE_SHEET_EVENTS.need), concern: () => api.trackEvent(CABINET_GUIDE_SHEET_EVENTS.concern), phase: () => api.trackEvent(CABINET_GUIDE_SHEET_EVENTS.phase), note: () => api.trackEvent(CABINET_GUIDE_SHEET_EVENTS.note) };
// Открытия листов из «Справочника» — свои события, не concept_guide_* схемы случая.
const REFERENCE_TRACK: GuideOpenTrack = { mode: () => api.trackEvent(CABINET_GUIDE_SHEET_EVENTS.mode), schema: () => api.trackEvent(CABINET_GUIDE_SHEET_EVENTS.schema), technique: () => api.trackEvent(CABINET_GUIDE_SHEET_EVENTS.technique) };

/**
 * Листы «Справочника»: `open` открывает лист строки списка, `sheets` — открытые листы стопкой. Режим, схема и техника —
 * те же листы, что в схеме случая (useConceptGuide), без клиента, пока он не выбран («У клиентов»): без «Дать заданием» и истории;
 * «В план» — с выбором клиентов. Потребность, запрос, фаза и раздел «Для терапевта» — ReferenceSheet.
 * `onLeaveSheet` — сверху стал другой лист или листов не осталось: выбранный на прежнем листе клиент дальше не идёт.
 */
export function useReferenceSheets(
  texts: Guide | null, tr: Tr, client?: GuideMarkClient, opts: { track?: GuideOpenTrack; onAdded?: () => void; onLeaveSheet?: () => void } = {},
) {
  // plan и «Про клиента» без клиента: листы дают выбрать клиентов; лист «Для терапевта» — с тем же «Про клиента»
  const guide = useConceptGuide({
    track: { ...OWN_TRACK, ...(opts.track ?? REFERENCE_TRACK) }, plan: { clientId: client?.id, onAdded: opts.onAdded }, pickClient: !client, client,
    extra: (entry, on) => texts && <ReferenceSheet texts={texts} tr={tr} entry={entry} on={on} />,
  });
  const { onLeaveSheet } = opts;
  useEffect(() => { onLeaveSheet?.(); }, [guide.top, onLeaveSheet]);
  return { open: (item: ReferenceItem) => guide.open({ kind: item.kind, id: item.id }), sheets: guide.sheets, markCoping: guide.markCoping };
}
