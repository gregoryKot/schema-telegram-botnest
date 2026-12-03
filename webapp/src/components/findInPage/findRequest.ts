// Запрос «найти на открытом листе»: поиск (палитра ⌘K, список «Справочника») ставит его перед открытием
// результата, FindInPage забирает и ищет текст в листе или статье, появившихся после запроса.
import { FIND_TARGETS } from './pageRanges';

export interface FindRequest {
  query: string;
  at: number;
  /** Листы и статьи, открытые до запроса: искать надо в новом. */
  before: Set<Element>;
}

type Listener = (request: FindRequest) => void;
const listeners = new Set<Listener>();

/** Пустой запрос ничего не ставит. */
export function requestFind(query: string, now = Date.now()): void {
  const q = query.trim();
  if (!q) return;
  const request = { query: q, at: now, before: new Set(document.querySelectorAll(FIND_TARGETS)) };
  listeners.forEach((fn) => fn(request));
}

export function onFindRequest(fn: Listener): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
