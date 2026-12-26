import { api, type UserId } from '../../api';
import type { NotePlanTechnique } from '../../../../shared/src/therapy/noteCreateApi';
import { workTitle } from '../../../../shared/src/therapy/sessionWork/names';
import type { SessionWorkItem } from '../../../../shared/src/therapy/sessionWork/types';
import { withPlanMarkTracking } from '../../../../shared/src/share/pathAnalytics';
import type { TechniqueId } from '../../../../shared/src/schemaTherapy/guide';
import { techniqueDraft } from './guide/guidePlan';

/** Техники из «Что делали» — заготовками пунктов плана, та же форма, что у «В план» с листа техники. */
export function techniqueSeedsOfWork(work: SessionWorkItem[]): NotePlanTechnique[] {
  return work.flatMap((w) => {
    if (w.kind !== 'technique' || !w.refId) return [];
    const d = techniqueDraft({ id: w.refId as TechniqueId, name: workTitle(w) });
    return [{ text: d.parts[0], sourceAddress: d.sourceAddress, rubric: d.rubric }];
  });
}

export function createNoteWithTechniques(clientId: UserId, date: string, text: string, work: SessionWorkItem[], donePlanItemIds: number[]) {
  const seeds = techniqueSeedsOfWork(work);
  const extra: [NotePlanTechnique[]?] = seeds.length ? [seeds] : [];
  return api.createTherapistNote(clientId, date, text, work, donePlanItemIds, ...extra);
}

/** Чем кабинет сохраняет и удаляет итог сессии (useNoteComposer), с событиями аналитики. */
export const noteSenders = () => ({
  create: withPlanMarkTracking(api, createNoteWithTechniques),
  remove: api.deleteTherapistNote,
  onWorkSaved: (work: SessionWorkItem[]) =>
    api.trackEvent('cabinet_session_work', { items: work.length, kinds: [...new Set(work.map((w) => w.kind))] }),
});
