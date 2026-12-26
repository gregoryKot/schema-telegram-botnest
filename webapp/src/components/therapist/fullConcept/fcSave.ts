// Запись документа: по одной изменённой главе, каждая — от версии предыдущего ответа.
// 409 (второе окно, другой компьютер) — перечитать, наложить свои правки, повторить.
import type { UserId } from '../../../api';
import type { FullConceptView } from '../../../../../shared/src/therapy/fullConcept/api';
import { changedChapters, rebaseDoc } from '../../../../../shared/src/therapy/fullConcept/patch';
import { isStaleConflict } from '../../../../../shared/src/api/staleConflict';
import type { Doc } from './fcTypes';

export interface FcServer {
  getFullConcept: (clientId: UserId, opts?: { fresh?: boolean }) => Promise<FullConceptView>;
  saveFullConcept: (
    clientId: UserId,
    body: { baseVersion: string | null; patch: Doc },
    opts?: { keepalive?: boolean },
  ) => Promise<FullConceptView>;
}

/** Что лежит на сервере, насколько мы знаем. */
export interface FcBase {
  data: Doc;
  version: string | null;
}

const REBASE_TRIES = 2;

export async function saveChapters(
  server: FcServer,
  clientId: UserId,
  base: FcBase,
  /** Документ на экране: читается заново перед каждым запросом. */
  local: () => Doc,
  /** Чужая версия принесла новое — показать слитый документ. */
  onRebased: (doc: Doc) => void,
  keepalive: boolean,
  tries = 0,
): Promise<FcBase> {
  let saved = base;
  try {
    for (const chapter of changedChapters(base.data, local())) {
      const view = await server.saveFullConcept(
        clientId,
        { baseVersion: saved.version, patch: { [chapter]: local()[chapter] ?? {} } },
        keepalive ? { keepalive: true } : undefined,
      );
      saved = { data: view.data, version: view.version };
    }
    return saved;
  } catch (e) {
    if (tries >= REBASE_TRIES || !isStaleConflict(e)) throw e;
    const fresh = await server.getFullConcept(clientId, { fresh: true });
    if (fresh.unreadable) throw e;
    const merged = rebaseDoc(saved.data, local(), fresh.data);
    onRebased(merged);
    // `local` после onRebased отдаёт слитое и всё набранное позже.
    return saveChapters(server, clientId, fresh, local, onRebased, keepalive, tries + 1);
  }
}
