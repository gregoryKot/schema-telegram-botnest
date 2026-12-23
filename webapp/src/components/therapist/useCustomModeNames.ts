import { useCallback } from 'react';
import { idle, useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError } from '../../api';
import type { SessionWorkItem } from '../../../../shared/src/therapy/sessionWork/types';
import { customModeId, isCustomModeId } from '../modeMap/useCustomModes';

export interface NamedMode { id: string; name: string }

/** Есть ли в пунктах свой режим терапевта — тогда подписи без загрузки своих режимов не собрать. */
export const hasCustomMode = (work: readonly SessionWorkItem[] | undefined): boolean =>
  (work ?? []).some((item) => item.modeIds.some(isCustomModeId));

/**
 * Свои режимы терапевта для «Что делали»: выбор «С чем работали» и подписи под
 * записью и в журнале. Грузятся, когда понадобились (`needed`: открыт пункт
 * формы или в записях есть свой режим). Не загрузились — пусто и отчёт наверх,
 * выбор идёт по справочнику; удалённый свой режим подписи не даёт.
 */
export function useCustomModeNames(needed: boolean): NamedMode[] {
  const fetcher = useCallback(async (): Promise<NamedMode[]> => {
    if (!needed) return idle();
    try {
      return (await api.listCustomModes()).map((m) => ({ id: customModeId(m), name: m.name }));
    } catch (e) {
      reportClientError({ message: 'session work custom modes load failed', section: 'therapist.clientDetail', error: e });
      throw e;
    }
  }, [needed]);
  return useAsyncData<NamedMode[]>(fetcher, []).data;
}
