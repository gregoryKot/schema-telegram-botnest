// «Бывшие клиенты» терапевта (Т4): только чтение его записей о клиенте, который отключился. Формы ответов — как у ручек активного клиента.
import type { UserId } from '../userId';
import type { FormerClientsResponse } from '../apiTypes';
import type { ClientConceptualizationBase } from './clientConceptualization';
import type { TherapistNotesPage } from './notesPage';
import type { PlanItem } from './plan/planItem';
import type { PathResponse } from './path/pathApi';

interface Transport {
  get<T>(path: string): Promise<T>;
}

const BASE = '/api/therapy/former-clients';
// Бывший клиент — код завершённой связи (urlCode строки списка): её ищет FormerClientRefGuard.
const at = (id: UserId) => `${BASE}/${id}`;

export const createFormerClientsApi = (t: Transport) => ({
  listFormerClients: () => t.get<FormerClientsResponse>(BASE),
  getFormerNotes: (id: UserId) => t.get<TherapistNotesPage>(`${at(id)}/notes`),
  getFormerConcept: (id: UserId) =>
    t.get<ClientConceptualizationBase | null>(`${at(id)}/conceptualization`),
  getFormerModeMaps: (id: UserId) =>
    t.get<{ id: number; title: string }[]>(`${at(id)}/mode-maps`),
  getFormerPlan: (id: UserId) => t.get<PlanItem[]>(`${at(id)}/plan`),
  getFormerPath: (id: UserId) => t.get<PathResponse>(`${at(id)}/path`),
});
