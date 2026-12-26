// Что отправить и как наложить свои правки поверх чужой версии (409).
import type { FcChapterKey, FullConceptDoc } from './types';
import { FC_CHAPTERS } from './model';

const isRecord = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
// Порядок ключей не в счёт: сервер отдаёт поля в порядке формы, а не набора.
const stable = (v: unknown): string =>
  JSON.stringify(v, (_key, value: unknown) =>
    isRecord(value)
      ? Object.fromEntries(
          Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)),
        )
      : value,
  );
const same = (a: unknown, b: unknown) => stable(a) === stable(b);

/** Главы, изменённые относительно последнего ответа сервера. */
export function changedChapters(
  base: FullConceptDoc,
  local: FullConceptDoc,
): FcChapterKey[] {
  return FC_CHAPTERS.filter((k) => !same(base[k], local[k]));
}

// Своё изменённое поле побеждает, нетронутое берётся с сервера; список — целиком.
function merge(base: unknown, local: unknown, server: unknown): unknown {
  if (same(base, local)) return server;
  if (!isRecord(local) || !isRecord(server)) return local;
  const from = isRecord(base) ? base : {};
  const out: Record<string, unknown> = {};
  for (const key of new Set([...Object.keys(server), ...Object.keys(local)])) {
    const value = merge(from[key], local[key], server[key]);
    if (value !== undefined) out[key] = value;
  }
  return out;
}

export function rebaseDoc(
  base: FullConceptDoc,
  local: FullConceptDoc,
  server: FullConceptDoc,
): FullConceptDoc {
  return merge(base, local, server) as FullConceptDoc;
}
