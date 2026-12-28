import { useCallback } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError } from '../../api';
import { hasConnectedTherapist } from '../../../../shared/src/utils/therapistContact';
import { pathFacts, pathStep, type PathStep } from '../../../../shared/src/path/pathStep';
import { todayStr } from '../../../../shared/src/utils/format';
import type { JourneyData } from '../../../../shared/src/journey/journeyMeta';

/** `step: null` — не показывать: есть терапевт, грузится (`pending`) или сбой; `firstEver: null` — ещё грузится; сбой новичком не считаем. */
export function usePathStep({ todayMarked, refreshKey }: { todayMarked?: boolean; refreshKey?: number } = {}) {
  const own = !hasConnectedTherapist();
  const fetcher = useCallback(async (): Promise<JourneyData> => {
    try {
      return await api.getJourney();
    } catch (e) {
      reportClientError({ message: 'path step load failed', section: 'usePathStep', error: e });
      throw e;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refreshKey: перечитать после изменения
  }, [refreshKey]);
  const { data, failed, reload } = useAsyncData<JourneyData | null>(fetcher, null);
  // План на трудный день ещё негде сохранить (следующий PR пути) — planSaved не передаётся.
  const step: PathStep | null = own && data ? pathStep(pathFacts({ journey: data, today: todayStr(), todayMarked })) : null;
  return {
    step,
    pending: own && !data && !failed,
    firstEver: data ? data.counts.trackerDays === 0 : failed ? false : null,
    reload,
  };
}
