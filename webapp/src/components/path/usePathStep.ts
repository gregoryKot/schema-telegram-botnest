import { useCallback, useEffect } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError } from '../../api';
import { hasConnectedTherapist } from '../../../../shared/src/utils/therapistContact';
import { pathFacts, pathStep, type PathFacts, type PathStep } from '../../../../shared/src/path/pathStep';
import { todayStr } from '../../../../shared/src/utils/format';
import type { JourneyData } from '../../../../shared/src/journey/journeyMeta';
import { SELF_MAP_LINK_EVENT, type SelfMapLinkTarget } from '../../../../shared/src/share/analytics';

const PLAN_CHANGED = 'sk-hard-day-plan';
/** План сохранили или удалили — все открытые экраны пути перечитывают шаг. */
export const announcePlanChanged = () => { window.dispatchEvent(new Event(PLAN_CHANGED)); };

export const trackPath = (to: SelfMapLinkTarget) => { void api.trackEvent(SELF_MAP_LINK_EVENT, { to }); };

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
  const { data, failed, reload, retry } = useAsyncData<JourneyData | null>(fetcher, null);
  useEffect(() => {
    const again = () => { void reload(); };
    window.addEventListener(PLAN_CHANGED, again);
    return () => window.removeEventListener(PLAN_CHANGED, again);
  }, [reload]);
  const facts: PathFacts | null = data ? pathFacts({ journey: data, today: todayStr(), todayMarked }) : null;
  const step: PathStep | null = own && facts ? pathStep(facts) : null;
  return {
    step, own,
    facts,
    failed,
    retry,
    pending: own && !data && !failed,
    firstEver: data ? data.counts.trackerDays === 0 : failed ? false : null,
    reload,
  };
}
