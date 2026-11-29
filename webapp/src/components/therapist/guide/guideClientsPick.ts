import { createContext } from 'react';
import type { GuideMarkClient } from './marks/useClientGuideMarks';

/** Клиент терапевта с записями его концептуализации. */
export interface ClientConcept extends GuideMarkClient { modeIds: readonly string[]; schemaIds: readonly string[] }

/** Раздел «Справочник» без клиента: у кого из клиентов есть запись и как войти в контекст клиента. */
export interface GuideClientsPick {
  clients: readonly ClientConcept[];
  pick: (client: ClientConcept, kind: 'mode' | 'schema') => void;
}

export const GuideClientsPickContext = createContext<GuideClientsPick | null>(null);

/** Клиенты, у которых режим или схема `id` есть в концептуализации. */
export function clientsWith(clients: readonly ClientConcept[], kind: 'mode' | 'schema', id: string): ClientConcept[] {
  return clients.filter((c) => (kind === 'mode' ? c.modeIds : c.schemaIds).includes(id));
}
