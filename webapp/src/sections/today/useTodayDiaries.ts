import { useCallback } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError } from '../../api';
import type { ModeDiaryEntry } from '../../../../shared/src/types';
import { buildDiaryFeed, casesTodayCount, lastEntryAt, type FeedEntry } from './todayFeedModel';

interface DiariesState {
  /** Записи трёх дневников за сегодня (без строки трекера). */
  feed: FeedEntry[];
  /** Разборов «Что случилось» за сегодня (записи режимов с fromCase). */
  casesToday: number;
  lastAt: string | null;
  /** Все записи дневника режимов — сигнал моста к терапевту считает повторы. */
  modeEntries: ModeDiaryEntry[];
}
const EMPTY: DiariesState = { feed: [], casesToday: 0, lastAt: null, modeEntries: [] };

// Три дневника главной «Сегодня»: записи за сегодня для ленты, счётчики для
// плиток. Перечитывание (reloadDiaries, refreshKey) держит прежние значения до
// ответа: подписи плиток не гаснут после каждого закрытого листа. Сбой источника — в reportClientError, экран
// остаётся с пустым состоянием.
export function useTodayDiaries(refreshKey: number | undefined) {
  const fetcher = useCallback(async (): Promise<DiariesState> => {
    try {
      const [schema, mode, gratitude] = await Promise.all([api.getSchemaDiary(), api.getModeDiary(), api.getGratitudeDiary()]);
      const src = { schema, mode, gratitude };
      return { feed: buildDiaryFeed(src), casesToday: casesTodayCount(src), lastAt: lastEntryAt(src), modeEntries: mode };
    } catch (e) {
      reportClientError({ message: 'today diaries background load failed', section: 'today', error: e });
      throw e;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refreshKey: перечитать после изменения
  }, [refreshKey]);
  const { data, failed, reload } = useAsyncData<DiariesState | null>(fetcher, null);
  const reloadDiaries = useCallback(() => { void reload(); }, [reload]);

  return { ...(data ?? EMPTY), diariesLoaded: data !== null || failed, reloadDiaries };
}
