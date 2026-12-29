// Путь открытого клиента приходит с карточкой вместе с планом: «Сессии» и «План» открываются сразу целиком.
import { api, reportClientError, type UserId } from '../../api';
import type { TherapyPath } from '../../../../shared/src/therapy/path/pathModel';
import type { ClientPlan } from './useClientPlan';

/** null — пути нет, undefined — не пришёл (это не «пути нет»: вкладка «План» перечитает его сама). Не бросает. */
export async function loadClientPath(clientId: UserId): Promise<TherapyPath | null | undefined> {
  try {
    return (await api.getTherapyPath(clientId)).path;
  } catch (e) {
    reportClientError({ message: 'therapy path load failed', section: 'therapist.path', error: e });
    return undefined;
  }
}

/** Что вкладка «План» показывает до своего запроса. Чего-то нет — null: вкладка грузит сама. */
export const planSeed = ({ items, failed, path }: ClientPlan) => (failed || path === undefined ? null : { items: [...items], path });
