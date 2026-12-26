// Ручки пути клиента (#1522; все, кроме `my-path`, — терапевта). Отдельным модулем, как planApi.ts: api.ts сайта упирается
// в лимит размера файла (правило №10). Ответ каждой ручки — путь целиком: экран просто заменяет его.
import type { UserId } from '../../userId';
import type { CreatePathBody } from './pathCreateBody';
import type { ClientPathView, PathPhaseDraft, TherapyPath } from './pathModel';

interface PathTransport {
  get<T>(path: string): Promise<T>;
  postJson<T>(path: string, body: unknown): Promise<T>;
  patchJson<T>(path: string, body: unknown): Promise<T>;
  del(path: string): Promise<void>;
}

export interface PathPhasePatch {
  name?: string;
  goal?: string | null;
  weeks?: number | null;
  note?: string | null;
  criteriaDone?: number[];
  startedAt?: string | null;
  endedAt?: string | null;
}

export interface PathResponse {
  path: TherapyPath | null;
}

const BASE = '/api/therapy/path';
const at = (clientId: UserId) => `${BASE}/${clientId}`; // клиент — код карточки (Т8)

export const createPathApi = (t: PathTransport) => ({
  /** Пути нет — `{ path: null }`. */
  getTherapyPath: (clientId: UserId) => t.get<PathResponse>(at(clientId)),
  /** Путь уже есть — 409. */
  createTherapyPath: (clientId: UserId, body: CreatePathBody) =>
    t.postJson<PathResponse>(at(clientId), body),
  /** Старт пути, день `YYYY-MM-DD`: плановые даты фаз пересчитываются. */
  setTherapyPathStart: (clientId: UserId, startDate: string) =>
    t.patchJson<PathResponse>(at(clientId), { startDate }),
  /** «Показать клиенту»: фазы и «мы здесь» в его «Мой терапевт». */
  setTherapyPathShown: (clientId: UserId, shown: boolean) =>
    t.patchJson<PathResponse>(`${at(clientId)}/shown`, { shown }),
  /** Клиент: свой путь, если терапевт его показал; иначе 404. */
  getMyTherapyPath: () => t.get<ClientPathView>('/api/therapy/my-path'),
  deleteTherapyPath: (clientId: UserId) => t.del(at(clientId)), // фазы — каскадом, пункты плана — без фазы
  addPathPhase: (clientId: UserId, draft: PathPhaseDraft) =>
    t.postJson<PathResponse>(`${at(clientId)}/phases`, draft),
  /** Новый порядок: ровно все id фаз пути. */
  reorderPathPhases: (clientId: UserId, ids: number[]) =>
    t.postJson<PathResponse>(`${at(clientId)}/phases/order`, { ids }),
  updatePathPhase: (id: number, body: PathPhasePatch) =>
    t.patchJson<PathResponse>(`${BASE}/phases/${id}`, body),
  /** Закрывает фазу днём `date` и начинает следующую тем же днём. */
  advancePathPhase: (id: number, date: string) =>
    t.postJson<PathResponse>(`${BASE}/phases/${id}/advance`, { date }),
  /** «Вернуть в работу»: отмена перехода; следующая фаза снова впереди. */
  reopenPathPhase: (id: number) =>
    t.postJson<PathResponse>(`${BASE}/phases/${id}/reopen`, {}),
  /** DELETE ответа не читает (транспорт), поэтому путь перечитывается следом. */
  deletePathPhase: (clientId: UserId, id: number) =>
    t.del(`${BASE}/phases/${id}`).then(() => t.get<PathResponse>(at(clientId))),
});

export type PathApi = ReturnType<typeof createPathApi>;
