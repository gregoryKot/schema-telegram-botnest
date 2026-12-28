// Ключ повтора создающего POST. Таймаут не говорит, записал ли сервер: человек
// жмёт «Сохранить» ещё раз, и без ключа появлялся дубль. Тот же путь и то же
// тело после сбоя уходят с прежним ключом — сервер отдаёт уже созданную строку
// (src/utils/create-once.ts). После успеха ключ забывается: вторая такая же
// запись нарочно — отдельная запись.
export const REQUEST_KEY_HEADER = 'Idempotency-Key';

const KEY_TTL_MS = 10 * 60_000;

const CREATE_PATHS = new Set([
  '/api/diary/schema',
  '/api/diary/mode',
  '/api/practices',
  '/api/plan',
  '/api/belief-checks',
  '/api/letters',
  '/api/flashcards',
  '/api/phrase-checks',
  '/api/self-answers',
]);

const pending = new Map<string, { key: string; at: number }>();

// getRandomValues, а не randomUUID: тот есть не во всех webview мессенджеров.
const newKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');

export interface RequestKey {
  headers: Record<string, string>;
  /** Ключ отработал: запись подтверждена или он занят другим аккаунтом (409). */
  settle: () => void;
}

export function requestKeyFor(
  method: string | undefined,
  path: string,
  body: unknown,
): RequestKey {
  if (method !== 'POST' || !CREATE_PATHS.has(path) || typeof body !== 'string')
    return { headers: {}, settle: () => undefined };
  const now = Date.now();
  for (const [id, p] of pending)
    if (now - p.at > KEY_TTL_MS) pending.delete(id);
  const id = `${path}\n${body}`;
  const entry = pending.get(id) ?? { key: newKey(), at: now }; // срок — от первой попытки
  pending.set(id, entry);
  return {
    headers: { [REQUEST_KEY_HEADER]: entry.key },
    settle: () => void pending.delete(id),
  };
}
