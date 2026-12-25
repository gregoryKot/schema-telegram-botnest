import { api, type ClientConceptualization, type UserId } from '../../api';
import { isStaleConflict as isStale } from '../../../../shared/src/api/staleConflict';
import type { OwnSave } from './conceptOwnSaves';
import { chunkConceptPatch, conceptPatch, rebaseConcept } from '../../../../shared/src/therapy/conceptGraph/conceptPatch';

type Concept = ClientConceptualization;
type Local = Partial<Concept>;

/** Состояние карточки, которое трогает отправка (useConceptAutosave). */
export interface ConceptSaveHost {
  isOpen: (clientId: UserId) => boolean;
  /** Текущие правки открытой карточки — с набранным, пока шёл запрос. */
  currentLocal: () => Local;
  /** Свежая версия сервера и правки поверх неё (после 409). */
  rebased: (clientId: UserId, fresh: Concept | null, next: Local) => void;
  /** Ответ части патча: от него считается следующая часть и следующее сохранение. */
  acked: (saved: Concept) => void;
}

/**
 * Как слать: `leaving` — досылка при уходе (keepalive). `restore` — «Восстановить» версию: флаг уходит
 * с первой принятой частью патча и здесь же снимается — снимок «до» на сервере нужен один; остался
 * true после отказа — откат не дошёл. `own` — conceptOwnSaves.ts: после сохранения без ответа уходит `afterOwnSave`.
 */
interface ConceptSendHow { leaving: boolean; restore?: boolean; restoreSavedAt?: string; own: OwnSave }

const REBASE_TRIES = 2;

// Патч частями (≤ CONCEPT_PATCH_LINKS_MAX связей на запрос), каждая — от версии предыдущего ответа
// (shared/src/therapy/conceptGraph/conceptPatch.ts). Пустой патч — ни одного запроса, ответ — база.
async function post(host: ConceptSaveHost, clientId: UserId, base: Concept | null, local: Local, how: ConceptSendHow) {
  let saved = base;
  let afterOwnSave = how.own.afterUnanswered;
  for (const part of chunkConceptPatch(conceptPatch(base, local))) {
    const body = { ...part, baseVersion: saved?.updatedAt ?? null, ...(afterOwnSave ? { afterOwnSave: true as const } : {}), ...(how.restore ? { restore: true as const, ...(how.restoreSavedAt ? { restoreSavedAt: how.restoreSavedAt } : {}) } : {}) };
    saved = await (how.leaving ? api.saveConceptualization(clientId, body, { keepalive: true }) : api.saveConceptualization(clientId, body));
    how.restore = false;
    if (host.isOpen(clientId)) {
      // Патч лёг поверх невиданной версии: без чужих полей оттуда следующая правка их откатит.
      if (afterOwnSave) host.rebased(clientId, saved, rebaseConcept(base, host.currentLocal(), saved));
      else host.acked(saved);
    }
    afterOwnSave = false;
  }
  return saved;
}

/**
 * Сохраняет правки `local` клиента против `base` (последний ответ сервера). 409 — строку изменили
 * (холст в другом окне, вторая вкладка): перечитать, наложить правки на свежую версию и повторить.
 * Досылка при уходе (`leaving`) повторяет так же: скрытая вкладка жива.
 */
export async function saveConceptPatch(
  host: ConceptSaveHost, clientId: UserId, base: Concept | null, local: Local, how: ConceptSendHow, tries = 0,
): Promise<Concept | null> {
  try {
    return await post(host, clientId, base, local, how);
  } catch (e) {
    if (tries >= REBASE_TRIES || !isStale(e)) throw e;
    const fresh = await api.getConceptualization(clientId, { fresh: true });
    const open = host.isOpen(clientId);
    if (!open && how.own.superseded()) return fresh; // новее уже на сервере — старым его не перекрывать
    const next = rebaseConcept(base, open ? host.currentLocal() : local, fresh);
    if (open) host.rebased(clientId, fresh, next);
    return saveConceptPatch(host, clientId, fresh, next, how, tries + 1);
  }
}
