import { api, reportClientError, type UserId } from '../../api';
import type { PlanItem } from '../../../../shared/src/therapy/plan/planItem';
import type { ClientPlan } from './useClientPlan';
import type { TherapyPath } from '../../../../shared/src/therapy/path/pathModel';

export type SessionPlanData = { items: PlanItem[]; path?: TherapyPath | null; failed: boolean };

/** План карточки до своего запроса: пункты листа стоят сразу. План не пришёл — null: форма спросит сама. */
export const cardSessionPlan = ({ items, path, failed }: ClientPlan): SessionPlanData | null =>
  failed ? null : { items: [...items], path, failed: false };

export const reportSessionPlan = (message: string, error: unknown) =>
  reportClientError({ message, section: 'therapist.sessionPlan', error });

/** План и путь клиента; путь не пришёл — undefined (это не «пути нет»), план не пришёл — `failed`. */
export async function loadSessionPlan(clientId: UserId): Promise<SessionPlanData> {
  const path = api.getTherapyPath(clientId).then((r) => r.path, () => undefined);
  try {
    const [items, p] = await Promise.all([api.getTherapyPlan(clientId), path]);
    return { items, path: p, failed: false };
  } catch (e) {
    reportSessionPlan('session plan load failed', e);
    return { items: [], failed: true };
  }
}
