// Личные шаблоны пути терапевта (только терапевт): список, «сохранить путь как шаблон», удаление.
import type { UserId } from '../../userId';
import type { OwnTemplateView } from './ownTemplate';

interface TemplatesTransport {
  get<T>(path: string): Promise<T>;
  postJson<T>(path: string, body: unknown): Promise<T>;
  del(path: string): Promise<void>;
}

const BASE = '/api/therapy/path-templates';

export const createPathTemplatesApi = (t: TemplatesTransport) => ({
  getPathTemplates: () => t.get<{ templates: OwnTemplateView[] }>(BASE),
  /** Структуру собирает сервер из пути клиента: названия фаз, сроки и пункты плана без данных клиента. */
  savePathAsTemplate: (clientId: UserId, name: string) =>
    t.postJson<OwnTemplateView>(BASE, { clientId: clientId, name }),
  deletePathTemplate: (id: number) => t.del(`${BASE}/${id}`),
});
