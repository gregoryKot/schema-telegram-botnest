import { useCallback } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError } from '../../api';
import { hasConnectedTherapist } from '../../../../shared/src/utils/therapistContact';
import { pathFacts, pathStep, type PathStep } from '../../../../shared/src/path/pathStep';
import { todayStr } from '../../../../shared/src/utils/format';
import type { JourneyData } from '../../../../shared/src/journey/journeyMeta';
import type { ModeDiaryEntry } from '../../../../shared/src/types';

interface Sources { journey: JourneyData; modeEntries: ModeDiaryEntry[] }

/**
 * Шаг пути самостоятельного клиента. `step: null` — не показывать: есть терапевт, ещё грузится
 * (`pending`) или сбой. `trackerDays` — дней с отметкой (null, пока неизвестно). `todayMarked` —
 * сегодня отмечено на этом экране.
 */
export function usePathStep({ todayMarked, refreshKey }: { todayMarked?: boolean; refreshKey?: number } = {}) {
  const own = !hasConnectedTherapist();
  const fetcher = useCallback(async (): Promise<Sources> => {
    try {
      const [journey, modeEntries] = await Promise.all([api.getJourney(), api.getModeDiary()]);
      return { journey, modeEntries };
    } catch (e) {
      reportClientError({ message: 'path step load failed', section: 'usePathStep', error: e });
      throw e;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refreshKey: перечитать после изменения
  }, [refreshKey]);
  const { data, failed, reload } = useAsyncData<Sources | null>(fetcher, null);
  // План на трудный день ещё негде сохранить (следующий PR пути) — planSaved не передаётся.
  const step: PathStep | null = own && data ? pathStep(pathFacts({ ...data, today: todayStr(), todayMarked })) : null;
  return {
    step,
    pending: own && !data && !failed,
    trackerDays: data ? data.journey.counts.trackerDays : failed ? 0 : null,
    reload,
  };
}
