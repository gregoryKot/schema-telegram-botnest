import { useCallback, useMemo } from 'react';
import { api, type UserId } from '../../../api';
import { announceConceptAppended } from '../../modeMap/conceptAppendedEvent';
import type { ClientDetail } from '../clientSheetTypes';
import type { GuideEntryKind } from './guideClientsPick';
import { guideMarkClient } from './marks/useClientGuideMarks';

export const CONCEPT_FIELD = { mode: 'modeIds', schema: 'schemaIds', concern: 'concernIds' } as const;

/**
 * «Добавить в концептуализацию» из карточки клиента: дописывает запись на сервере и сообщает вкладке тем же событием, что и холст
 * (announceConceptAppended), поэтому плашка и вкладка «Концептуализация» меняются сразу, без перезагрузки и без потери правок.
 */
export function useDetailConceptAdd(clientId: UserId | undefined) {
  return useCallback(async (kind: GuideEntryKind, id: string) => {
    if (clientId == null) return;
    const saved = await api.appendConceptualization(clientId, { [CONCEPT_FIELD[kind]]: [id] });
    api.trackEvent('guide_concept_add', { kind, from: 'card' });
    announceConceptAppended({ clientId, concept: saved });
  }, [clientId]);
}

/** Клиент карточки для контекста справочника и его «Добавить в концептуализацию». */
export function useDetailGuideClient({ selectedClient }: ClientDetail) {
  const client = useMemo(() => guideMarkClient(selectedClient), [selectedClient]);
  return { client, onAdd: useDetailConceptAdd(selectedClient?.telegramId) };
}
