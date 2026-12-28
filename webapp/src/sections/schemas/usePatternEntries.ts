// Записи дневников схем и режимов для «Мои паттерны»: статус строки и список в PatternSheet — один запрос.
// Провал — отчёт, статус строки не показывается. Есть source (профиль: useAboutMe) — своего запроса нет.
import { useCallback, type Dispatch, type SetStateAction } from 'react';
import { idle, useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError } from '../../api';
import type { SchemaDiaryEntry, ModeDiaryEntry } from '../../types';

export interface PatternEntries {
  schemaEntries: SchemaDiaryEntry[];
  setSchemaEntries: Dispatch<SetStateAction<SchemaDiaryEntry[]>>;
  modeEntries: ModeDiaryEntry[];
  setModeEntries: Dispatch<SetStateAction<ModeDiaryEntry[]>>;
}
export type PatternEntriesSource = PatternEntries & { ready: boolean; failed?: boolean; retry?: () => void };

type Loaded = { schema: SchemaDiaryEntry[]; mode: ModeDiaryEntry[] };
const NO_SCHEMA: SchemaDiaryEntry[] = [], NO_MODE: ModeDiaryEntry[] = [];
const apply = <T>(next: SetStateAction<T>, prev: T): T => (typeof next === 'function' ? (next as (p: T) => T)(prev) : next);

export function usePatternEntries(source?: PatternEntriesSource): PatternEntriesSource {
  const external = !!source;
  const fetcher = useCallback(async () => {
    if (external) return idle<Loaded>();
    try {
      const [schema, mode] = await Promise.all([api.getSchemaDiary(), api.getModeDiary()]);
      return { schema, mode };
    } catch (e) {
      reportClientError({ message: 'schemas pattern diary load failed', section: 'schemas', error: e });
      throw e;
    }
  }, [external]);
  const { data, setData, failed, retry } = useAsyncData<Loaded | null>(fetcher, null);
  const setSchemaEntries = useCallback((next: SetStateAction<SchemaDiaryEntry[]>) => setData(d => d && { ...d, schema: apply(next, d.schema) }), [setData]);
  const setModeEntries = useCallback((next: SetStateAction<ModeDiaryEntry[]>) => setData(d => d && { ...d, mode: apply(next, d.mode) }), [setData]);

  return source ?? { schemaEntries: data?.schema ?? NO_SCHEMA, setSchemaEntries, modeEntries: data?.mode ?? NO_MODE, setModeEntries, ready: !!data, failed, retry };
}
