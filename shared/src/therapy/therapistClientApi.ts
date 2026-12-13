// Ручки терапевта про одного клиента: адрес — код карточки (clientCode, Т8 (Б)), не id. Модулем
// рядом с sharedApi.ts (тот упёрся в лимит, №10); собирается в него же — buildSharedApi.
import type { ApiTransport } from '../api/sharedApi';
import type { UserId } from '../userId';
import type { TherapyClientSummary } from '../types';
import type { ClientData, TherapistNote, UserTask } from '../apiTypes';
import type { UserModeNote, UserSchemaNote } from '../notes/types';
import type { CardClaim } from './cardClaims';
import type { TherapistNotesPage } from './notesPage';
import type { SessionWorkEntry, SessionWorkItem } from './sessionWork/types';
import {
  adoptClientCode,
  clientCode as ref,
  withClaimCodes,
  withClientCodes,
} from './clientCodes';

type InviteLinks = { code: string; url: string; tgUrl?: string | null };

export const createTherapistClientApi = (t: ApiTransport) => ({
  // Списки несут код карточки: по нему ручки ниже адресуют клиента.
  getTherapyClients: () =>
    t.get<TherapyClientSummary[]>('/api/therapy/clients').then(withClientCodes),
  addVirtualClient: (name: string) =>
    t
      .postJson<TherapyClientSummary[]>('/api/therapy/clients/virtual', {
        name,
      })
      .then(withClientCodes),
  removeClient: (id: UserId) => t.del(`/api/therapy/clients/${ref(id)}`),
  renameClient: (clientId: UserId, alias: string) =>
    t.post(`/api/therapy/rename-client/${ref(clientId)}`, { alias }),
  requestYsq: (clientId: UserId) =>
    t.post(`/api/therapy/request-ysq/${ref(clientId)}`, {}),
  // Приглашение из карточки офлайн-клиента (clientId < 0): её данные переедут на
  // аккаунт, когда терапевт подтвердит сверку. Повтор отдаёт тот же живой код.
  createOfflineClientInvite: (clientId: UserId) =>
    t.postJson<InviteLinks>(`/api/therapy/clients/${ref(clientId)}/invite`, {}),
  // Сверка «тот же человек?» для кода из офлайн-карточки (S8, cardClaims.ts).
  getCardClaims: () =>
    t.get<CardClaim[]>('/api/therapy/card-claims').then(withClaimCodes),
  // «Да»: карточка (id = -cardId) отдаёт аккаунту записи и код — адрес аккаунта меняется сразу.
  resolveCardClaim: (clientId: UserId, cardId: number, accept: boolean) =>
    t
      .post(`/api/therapy/card-claims/${ref(clientId)}`, { cardId, accept })
      .then(() => {
        if (accept) adoptClientCode(-cardId, clientId);
      }),
  getTherapyTasksForClient: (clientId: UserId) =>
    t.get<UserTask[]>(`/api/therapy/tasks/client/${ref(clientId)}`),
  getTherapistNotes: (clientId: UserId) =>
    t.get<TherapistNotesPage>(`/api/therapy/notes/${ref(clientId)}`),
  /** Пункты «Что делали» всех сессий клиента (страница заметок отдаёт только свежие). */
  getSessionWork: (clientId: UserId) =>
    t.get<{ entries: SessionWorkEntry[] }>(
      `/api/therapy/notes/${ref(clientId)}/work`,
    ),
  createTherapistNote: (
    clientId: UserId,
    date: string,
    text: string,
    work: SessionWorkItem[] = [],
    planItemIds: number[] = [],
  ) =>
    t.postJson<TherapistNote>(`/api/therapy/notes/${ref(clientId)}`, {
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
  ) => t.post(`/api/therapy/session-info/${ref(clientId)}`, body),
  getTherapyClientData: (clientId: UserId) =>
    t.get<ClientData>(`/api/therapy/client-data/${ref(clientId)}`),
  // Разборы фразы (упражнение «Критик или забота?») — сайту
  // нужны для «Тёплых слов»: в коллекцию идут помеченные inWarmWords.
  getClientSchemaNotes: (clientId: UserId) =>
    t.get<UserSchemaNote[]>(
      `/api/therapy/client/${ref(clientId)}/schema-notes`,
    ),
  getClientModeNotes: (clientId: UserId) =>
    t.get<UserModeNote[]>(`/api/therapy/client/${ref(clientId)}/mode-notes`),
});
