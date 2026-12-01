import { useCallback, useMemo } from 'react';
import { api, type UserId } from '../../../api';
import { announceConceptAppended } from '../../modeMap/conceptAppendedEvent';
import type { ClientDetail } from '../clientSheetTypes';
import type { GuideEntryKind } from './guideClientsPick';
import { guideMarkClient } from './marks/useClientGuideMarks';

export const CONCEPT_FIELD = { mode: 'modeIds', schema: 'schemaIds', concern: 'concernIds' } as const;

/**
 * «Добавить в концептуализацию» и «Убрать из концептуализации» из карточки клиента: меняет запись на сервере и сообщает вкладке
 * тем же событием, что и холст (announceConceptAppended), поэтому плашка и вкладка «Концептуализация» меняются сразу, без потери правок.
 */
export function useDetailConceptChange(clientId: UserId | undefined, op: 'add' | 'remove') {
  return useCallback(async (kind: GuideEntryKind, id: string) => {
    if (clientId == null) return;
    const body = { [CONCEPT_FIELD[kind]]: [id] };
    const saved = op === 'add' ? await api.appendConceptualization(clientId, body) : await api.removeFromConceptualization(clientId, body);
    if (op === 'add') api.trackEvent('guide_concept_add', { kind, from: 'card' });
    else api.trackEvent('guide_concept_remove', { kind, from: 'card' });
    if (saved) announceConceptAppended({ clientId, concept: saved });
  }, [clientId, op]);
}

/** Клиент карточки для контекста справочника, его «Добавить» и «Убрать». */
export function useDetailGuideClient({ selectedClient }: ClientDetail) {
  const client = useMemo(() => guideMarkClient(selectedClient), [selectedClient]);
  const id = selectedClient?.telegramId;
  return { client, onAdd: useDetailConceptChange(id, 'add'), onRemove: useDetailConceptChange(id, 'remove') };
}
