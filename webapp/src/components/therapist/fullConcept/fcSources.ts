// Что уже есть о клиенте в загруженной карточке — источник предложений. Ничего не
// пишет: концептуализация, карточки клиента, YSQ и колесо только читаются.
import type { NeedId } from '../../../../../shared/src/needs/types';
import type { ConceptModeLink, ConceptSchemaLink } from '../../../../../shared/src/apiTypes';
import type { ClientDetail } from '../clientSheetTypes';

export interface FcSources {
  memo: string;
  goals: string;
  triggers: string;
  modeTransitions: string;
  diary: ClientDetail['clientDiary'];
  tasks: ClientDetail['clientTasks'];
  currentProblems: string;
  earlyExperience: string;
  concernIds: string[];
  childhoodRatings: Record<string, number>;
  needNotes: Partial<Record<NeedId, string>>;
  schemaLinks: ConceptSchemaLink[];
  modeLinks: ConceptModeLink[];
  schemaNotes: ClientDetail['clientSchemaNotesData'];
  modeNotes: ClientDetail['clientModeNotesData'];
  /** Выраженные по последнему YSQ, сильные первыми. */
  ysqTop: string[];
  /** Схемы и режимы из концептуализации, затем отмеченные самим клиентом. */
  schemaIds: string[];
  modeIds: string[];
}

const union = (...lists: (string[] | undefined)[]) => [...new Set(lists.flatMap((l) => l ?? []))];

export function fcSources(detail: ClientDetail): FcSources {
  const concept = { ...detail.concept, ...detail.localConcept };
  const scores = new Map((detail.clientData?.ysqHistory?.[0]?.scores ?? []).map((s) => [s.id, s.avg ?? 0]));
  return {
    memo: detail.selectedClient?.memo ?? '',
    goals: concept.goals ?? '',
    triggers: concept.triggers ?? '',
    modeTransitions: concept.modeTransitions ?? '',
    diary: detail.clientDiary,
    tasks: detail.clientTasks,
    currentProblems: concept.currentProblems ?? '',
    earlyExperience: concept.earlyExperience ?? '',
    concernIds: detail.activeConcernIds,
    childhoodRatings: detail.clientData?.childhoodRatings ?? {},
    needNotes: Object.fromEntries((concept.needLinks ?? []).map((l) => [l.needId, l.notes.child ?? ''])),
    schemaLinks: concept.schemaLinks ?? [],
    modeLinks: concept.modeLinks ?? [],
    schemaNotes: detail.clientSchemaNotesData,
    modeNotes: detail.clientModeNotesData,
    ysqTop: [...detail.ysqSchemaIds].sort((a, b) => (scores.get(b) ?? 0) - (scores.get(a) ?? 0)),
    schemaIds: union(detail.activeSchemaIds, detail.selfSchemaIds),
    modeIds: union(detail.activeModeIds, detail.clientData?.myModeIds),
  };
}

export const FROM_CARD = 'из карточки клиента';
export const FROM_CONCEPT = 'из концептуализации';

/** Только непустые тексты, без повторов. */
export function suggestions(...items: [string | null | undefined, string][]) {
  const seen = new Set<string>();
  return items.flatMap(([text, from]) => {
    const value = text?.trim();
    if (!value || seen.has(value)) return [];
    seen.add(value);
    return [{ text: value, from }];
  });
}
