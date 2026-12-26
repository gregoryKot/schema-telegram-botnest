// Ручка «Сохранить» новой заметки. Отдельным модулем: therapistClientApi.ts в лимите размера (№10).
import type { UserId } from '../userId';
import type { ApiTransport } from '../api/sharedApi';
import type { TherapistNote } from '../apiTypes';
import type { PlanRubric } from './plan/planItem';
import type { SessionWorkItem } from './sessionWork/types';
// Техника из «Что делали» заготовкой пункта плана: названия и адреса знает только фронт.
export interface NotePlanTechnique {
  text: string;
  sourceAddress: string;
  rubric: PlanRubric;
}

export const createNoteCreateApi = (t: ApiTransport) => ({
  createTherapistNote: (
    clientId: UserId,
    date: string,
    text: string,
    work: SessionWorkItem[] = [],
    donePlanItemIds: number[] = [],
    planTechniques?: NotePlanTechnique[],
  ) =>
    t.postJson<TherapistNote>(`/api/therapy/notes/${clientId}`, {
      date,
      text,
      work,
      planItemIds: [],
      donePlanItemIds,
      planTechniques,
    }),
});
