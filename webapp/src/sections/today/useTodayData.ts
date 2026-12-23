import { useCallback } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError } from '../../api';
import type { UserProfile } from '../../types';
import { useTodayDiaries } from './useTodayDiaries';

// Фоновые загрузки главной «Сегодня»: профиль (имя) и три дневника. Сбой
// источника экран не роняет — уходит в reportClientError (раздел 'today'),
// блок остаётся с пустым состоянием.
export function useTodayData(refreshKey: number | undefined) {
  const diaries = useTodayDiaries(refreshKey);
  const fetchProfile = useCallback(() => api.getProfile().catch((e: unknown) => {
    reportClientError({ message: 'today profile background load failed', section: 'today', error: e });
    throw e;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refreshKey: перечитать после изменения
  }), [refreshKey]);
  const { data: profile } = useAsyncData<UserProfile | null>(fetchProfile, null);

  return { profile, ...diaries };
}
