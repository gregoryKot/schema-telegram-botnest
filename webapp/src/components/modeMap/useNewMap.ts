import { useCallback, useState } from 'react';
import { useReportedData } from '../../hooks/useAsyncData';
import { api, type ModeMapFull, type ModeMapKind, type ModeMapMeta, type UserId } from '../../api';
import { conceptGraphSource, type ConceptGraphFields } from '../../../../shared/src/therapy/conceptGraph/conceptGraphSource';
import type { ConceptGraphSource } from '../../../../shared/src/therapy/conceptGraph/conceptGraphTypes';
import { useAddressForm } from '../../utils/addressForm';
import { createConceptMap } from './createConceptMap';
import { newMapTitle } from './mapKinds';

/** Из чего собрать карту «Концептуализация»: поля ещё грузятся, собирать не из чего, не загрузились — или источник графа. */
export type ConceptSource = 'loading' | 'empty' | 'failed' | ConceptGraphSource;

/** Без режимов и схем карта вышла бы кругом потребностей без единой фигуры клиента — такой тип недоступен. */
export function conceptSourceOf(c: ConceptGraphFields | null | undefined): Exclude<ConceptSource, 'loading' | 'failed'> {
  const source = conceptGraphSource(c ?? {});
  return source.modeIds.length > 0 || source.schemaIds.length > 0 ? source : 'empty';
}

/** Концептуализация с сервера: тип «Концептуализация» собирается из сохранённых полей. */
function useConceptSource(clientId: UserId): ConceptSource {
  const fetcher = useCallback(async (): Promise<ConceptSource> => conceptSourceOf(await api.getConceptualization(clientId)), [clientId]);
  const { data, failed } = useReportedData<ConceptSource>('modeMap.conceptSource', fetcher, 'loading', clientId);
  return failed ? 'failed' : data; // не «пусто»: «Заполни поля» звучало бы ложью
}

/**
 * Создание карты по типу из «Новая карта» и экрана «нет карт» (#963):
 * «Концептуализация» собирается из полей (`createConceptMap`), остальные типы —
 * пустая карта со своим заголовком. Отказ не молчит: `failed` видит терапевт.
 */
export function useNewMap(clientId: UserId, maps: ModeMapMeta[], onCreated: (m: ModeMapFull) => void) {
  const form = useAddressForm();
  const concept = useConceptSource(clientId);
  const [creating, setCreating] = useState(false);
  const [failed, setFailed] = useState(false);

  async function create(kind: ModeMapKind) {
    if (kind === 'concept' && typeof concept === 'string') return; // кнопка недоступна; страховка от гонки
    setCreating(true);
    setFailed(false);
    try {
      const m = kind === 'concept' && typeof concept !== 'string'
        ? await createConceptMap({ clientId, source: concept, form, taken: maps.map(x => x.title) })
        : await api.createModeMap(clientId, newMapTitle(kind, maps), kind);
      onCreated(m);
    } catch {
      setFailed(true);
    } finally {
      setCreating(false);
    }
  }

  return { create, creating, failed, concept: typeof concept === 'string' ? concept : 'ready' as const };
}
