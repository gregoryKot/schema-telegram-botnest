// Личные шаблоны пути терапевта (только терапевт): список, «сохранить путь как шаблон», переименование, удаление.
import type { UserId } from '../../userId';
import { clientCode } from '../clientCodes';
import type { OwnTemplateView } from './ownTemplate';

interface TemplatesTransport {
  get<T>(path: string): Promise<T>;
  postJson<T>(path: string, body: unknown): Promise<T>;
  patchJson<T>(path: string, body: unknown): Promise<T>;
  del(path: string): Promise<void>;
}

const BASE = '/api/therapy/path-templates';

export const createPathTemplatesApi = (t: TemplatesTransport) => ({
  getPathTemplates: () => t.get<{ templates: OwnTemplateView[] }>(BASE),
  /** Структуру собирает сервер из пути клиента: названия фаз, сроки и пункты плана без данных клиента. */
  savePathAsTemplate: (clientId: UserId, name: string) =>
    t.postJson<OwnTemplateView>(BASE, { clientId: clientCode(clientId), name }),
  renamePathTemplate: (id: number, name: string) =>
    t.patchJson<OwnTemplateView>(`${BASE}/${id}`, { name }),
  deletePathTemplate: (id: number) => t.del(`${BASE}/${id}`),
});
