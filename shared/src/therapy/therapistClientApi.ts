// Ручки терапевта про одного клиента: адрес — код карточки (urlCode). Модулем
// рядом с sharedApi.ts (тот упёрся в лимит, №10); собирается в него же — buildSharedApi.
import type { UserId } from '../userId';
import type { ApiTransport } from '../api/sharedApi';
import type { TherapyClientSummary } from '../types';
import type { ClientData, TherapistNote, UserTask } from '../apiTypes';
import type { UserModeNote, UserSchemaNote } from '../notes/types';
import type { CardClaim } from './cardClaims';
import type { TherapistNotesPage } from './notesPage';
import type { SessionWorkEntry, SessionWorkItem } from './sessionWork/types';

type InviteLinks = { code: string; url: string; tgUrl?: string | null };

/** Клиент из старого кэша без кода не открывается (ключ — код): такого в списке нет. */
const withCode = (list: TherapyClientSummary[]): TherapyClientSummary[] =>
  Array.isArray(list) ? list.filter((c) => c.urlCode) : list;

export const createTherapistClientApi = (t: ApiTransport) => ({
  // Списки несут код карточки: по нему ручки ниже адресуют клиента.
  getTherapyClients: () =>
    t.get<TherapyClientSummary[]>('/api/therapy/clients').then(withCode),
  addVirtualClient: (name: string) =>
    t
      .postJson<TherapyClientSummary[]>('/api/therapy/clients/virtual', {
        name,
      })
      .then(withCode),
  removeClient: (id: UserId) => t.del(`/api/therapy/clients/${id}`),
  renameClient: (clientId: UserId, alias: string) =>
    t.post(`/api/therapy/rename-client/${clientId}`, { alias }),
  requestYsq: (clientId: UserId) =>
    t.post(`/api/therapy/request-ysq/${clientId}`, {}),
  // Приглашение из карточки офлайн-клиента: её данные переедут на
  // аккаунт, когда терапевт подтвердит сверку. Повтор отдаёт тот же живой код.
  createOfflineClientInvite: (clientId: UserId) =>
    t.postJson<InviteLinks>(`/api/therapy/clients/${clientId}/invite`, {}),
  // Сверка «тот же человек?» для кода из офлайн-карточки (S8, cardClaims.ts).
  getCardClaims: () =>
    t.get<CardClaim[]>('/api/therapy/card-claims'),
  // «Да»: карточка отдаёт аккаунту записи и код — клиент в списке меняется после перечитывания.
  resolveCardClaim: (clientCode: string, cardId: number, accept: boolean) =>
    t.post(`/api/therapy/card-claims/${clientCode}`, { cardId, accept }),
  getTherapyTasksForClient: (clientId: UserId) =>
    t.get<UserTask[]>(`/api/therapy/tasks/client/${clientId}`),
  getTherapistNotes: (clientId: UserId) =>
    t.get<TherapistNotesPage>(`/api/therapy/notes/${clientId}`),
  /** Пункты «Что делали» всех сессий клиента (страница заметок отдаёт только свежие). */
  getSessionWork: (clientId: UserId) =>
    t.get<{ entries: SessionWorkEntry[] }>(
      `/api/therapy/notes/${clientId}/work`,
    ),
  createTherapistNote: (
    clientId: UserId,
    date: string,
    text: string,
    work: SessionWorkItem[] = [],
    planItemIds: number[] = [],
  ) =>
    t.postJson<TherapistNote>(`/api/therapy/notes/${clientId}`, {
      date,
      text,
      work,
      planItemIds,
    }),
  updateSessionInfo: (
    clientId: UserId,
    body: {
      therapyStartDate?: string | null;
      nextSession?: string | null;
      meetingDays?: number[];
      memo?: string | null;
    },
  ) => t.post(`/api/therapy/session-info/${clientId}`, body),
  getTherapyClientData: (clientId: UserId) =>
    t.get<ClientData>(`/api/therapy/client-data/${clientId}`),
  // Разборы фразы (упражнение «Критик или забота?») — сайту
  // нужны для «Тёплых слов»: в коллекцию идут помеченные inWarmWords.
  getClientSchemaNotes: (clientId: UserId) =>
    t.get<UserSchemaNote[]>(
      `/api/therapy/client/${clientId}/schema-notes`,
    ),
  getClientModeNotes: (clientId: UserId) =>
    t.get<UserModeNote[]>(`/api/therapy/client/${clientId}/mode-notes`),
});
