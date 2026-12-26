import { api, reportClientError, type UserId } from '../../api';
import type { PlanItem } from '../../../../shared/src/therapy/plan/planItem';
import type { TherapyPath } from '../../../../shared/src/therapy/path/pathModel';

export type SessionPlanData = { items: PlanItem[]; path: TherapyPath | null; failed: boolean };

export const reportSessionPlan = (message: string, error: unknown) =>
  reportClientError({ message, section: 'therapist.sessionPlan', error });

/** План и путь клиента; путь не пришёл — без фаз, план не пришёл — `failed`. */
export async function loadSessionPlan(clientId: UserId): Promise<SessionPlanData> {
  const path = api.getTherapyPath(clientId).then((r) => r.path, () => null);
  try {
    const [items, p] = await Promise.all([api.getTherapyPlan(clientId), path]);
    return { items, path: p, failed: false };
  } catch (e) {
    reportSessionPlan('session plan load failed', e);
    return { items: [], path: null, failed: true };
  }
}
