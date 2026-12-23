// Чтение для листа «Запланировать практику»: свои практики и настройки (пояс, доставка).
import { useCallback } from 'react';
import { useAsyncData } from '../hooks/useAsyncData';
import { notifyReachable } from '../settings/notifyReach';
import type { PlanSheetApi, UserPracticeLike } from './usePlanSheetState';

function ianaToUtcOffset(iana: string): number {
  try {
    const now = new Date();
    const utcMs = new Date(
      now.toLocaleString('en-US', { timeZone: 'UTC' }),
    ).getTime();
    const localMs = new Date(
      now.toLocaleString('en-US', { timeZone: iana }),
    ).getTime();
    return Math.round((localMs - utcMs) / 3600000);
  } catch {
    return 3;
  }
}

/** `api` — стабильная ссылка (объект модуля площадки). */
export function usePlanSheetData(needId: string, api: PlanSheetApi) {
  // Сбой ≠ пусто: без failed свои практики молча пропадали из выбора.
  const loadPractices = useCallback(
    () => api.getPractices(needId),
    [needId, api],
  );
  const {
    data: userPractices,
    setData: setUserPractices,
    failed: practicesFailed,
  } = useAsyncData<UserPracticeLike[]>(loadPractices, []);
  const loadSettings = useCallback(
    () =>
      api
        .getSettings()
        .then((s) => ({
          tzOffset: ianaToUtcOffset(s.notifyTimezone),
          notifyReach: notifyReachable(s),
        }))
        .catch((e: unknown) => {
          console.error('getSettings failed', e);
          throw e;
        }),
    [api],
  );
  const { data: settings } = useAsyncData<{
    tzOffset: number;
    notifyReach: boolean | null;
  } | null>(loadSettings, null);
  return {
    userPractices,
    setUserPractices,
    practicesFailed,
    tzOffset: settings?.tzOffset ?? 0,
    notifyReach: settings?.notifyReach ?? null, // U5: дойдёт ли напоминание; null — ещё не знаем
  };
}
