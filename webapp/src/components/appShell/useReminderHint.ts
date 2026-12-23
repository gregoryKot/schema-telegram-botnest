import { useCallback, useState } from 'react';
import { idle, useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError } from '../../api';
import type { UserSettings } from '../../../../shared/src/apiTypes';
import { shouldShowReminderHint } from './reminderHintRules';
import { hasReminderHintSeen } from './reminderHintSeen';

export type ReminderHintState = 'checking' | 'show' | 'skip';

type Loaded = { state: 'show' | 'skip'; settings: UserSettings };

/** Грузит настройки только когда очередь дошла до шага и флага нет; сбой — не показываем, флаг не ставим. */
export function useReminderHint(active: boolean): { state: ReminderHintState; settings: UserSettings | null } {
  const [seen] = useState(hasReminderHintSeen);
  const fetcher = useCallback(async (): Promise<Loaded> => {
    if (!active || seen) return idle();
    try {
      const settings = await api.getSettings();
      return { state: shouldShowReminderHint(hasReminderHintSeen(), settings) ? 'show' : 'skip', settings };
    } catch (e) {
      reportClientError({ message: 'reminder hint: настройки не загрузились', section: 'appshell.bootstrap', error: e });
      throw e;
    }
  }, [active, seen]);
  const { data, failed } = useAsyncData<Loaded | null>(fetcher, null);

  return { state: seen || failed ? 'skip' : (data?.state ?? 'checking'), settings: data?.settings ?? null };
}
