import { useCallback } from 'react';
import { idle, useReportedData } from '../../../hooks/useAsyncData';
import { api } from '../../../api';

const NO_IDS: string[] = [];
const fetchIds = async () => (await api.getProfile()).ysq.activeSchemaIds;

/** «Мои» схемы из профиля: чипы сперва показывают их. Грузится, только когда выбор схемы нужен. */
export function useActiveSchemaIds(enabled: boolean): string[] | undefined {
  const fetcher = useCallback(async () => (enabled ? fetchIds() : idle<string[]>()), [enabled]);
  const { data, failed } = useReportedData<string[] | undefined>('diary.activeSchemas', fetcher, undefined);
  return data ?? (failed ? NO_IDS : undefined); // профиль вспомогательный: без него показываем все схемы
}
