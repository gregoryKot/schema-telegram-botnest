import { createContext } from 'react';
import type { TherapyClientSummary, UserId } from '../../../api';
import type { GuideMarkClient } from './marks/useClientGuideMarks';
import type { GuideArticleKind } from '../../../../../shared/src/schemaTherapy/guide/address/addressFormat';

export type GuideEntryKind = 'mode' | 'schema' | 'concern';

/** Клиент терапевта с записями его концептуализации и записями справочника, из которых взяты пункты его плана (`вид:id`). */
export interface ClientConcept extends GuideMarkClient {
  modeIds: readonly string[]; schemaIds: readonly string[]; concernIds: readonly string[]; planArticles: readonly string[];
}

/** Раздел «Справочник» без клиента: у кого из клиентов есть запись и как войти в контекст клиента. */
export interface GuideClientsPick {
  clients: readonly ClientConcept[];
  pick: (client: ClientConcept, kind: GuideEntryKind) => void;
  /** Все клиенты терапевта («Добавить клиенту»); пока не пришли или их нет — пусто. */
  roster: readonly TherapyClientSummary[];
  /** Дописывает запись в концептуализацию клиента; ошибка — отказ промиса. */
  add: (clientId: UserId, kind: GuideEntryKind, id: string, from: 'badge' | 'clients_block') => Promise<void>;
  /** Снимает запись из концептуализации клиента; ошибка — отказ промиса. */
  remove: (clientId: UserId, kind: GuideEntryKind, id: string, from: 'badge' | 'clients_block') => Promise<void>;
}

export const GuideClientsPickContext = createContext<GuideClientsPick | null>(null);

/** Клиенты, у которых режим, схема или запрос `id` есть в концептуализации. */
export function clientsWith(clients: readonly ClientConcept[], kind: GuideEntryKind, id: string): ClientConcept[] {
  return clients.filter((c) => (kind === 'mode' ? c.modeIds : kind === 'schema' ? c.schemaIds : c.concernIds).includes(id));
}

/** Клиенты, у которых в плане есть пункт из записи справочника `kind:id` (кроме снятых). */
export function clientsWithPlan(clients: readonly ClientConcept[], kind: GuideArticleKind, id: string): ClientConcept[] {
  return clients.filter((c) => c.planArticles.includes(`${kind}:${id}`));
}
