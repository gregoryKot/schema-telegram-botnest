// Что отправить и как наложить свои правки поверх чужой версии (409).
import type { FcChapterKey, FullConceptDoc } from './types';
import { FC_CHAPTERS, FC_MAX } from './model';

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

/** Списки, где у элемента есть свой ключ: сливаются поэлементно. */
const KEYED: Record<string, { key: string; max: number }> = {
  'life.problems': { key: 'id', max: FC_MAX.problems },
  'cycles.items': { key: 'id', max: FC_MAX.cycles },
  'goals.items': { key: 'id', max: FC_MAX.goals },
  'supervision.items': { key: 'id', max: FC_MAX.supervisions },
  'schemas.main': { key: 'schemaId', max: FC_MAX.main },
  'modes.child': { key: 'modeId', max: FC_MAX.childEpisodes },
  'modes.critics': { key: 'modeId', max: FC_MAX.critics },
  'modes.copings': { key: 'modeId', max: FC_MAX.copings },
};

function mergeList(
  base: unknown,
  local: unknown[],
  server: unknown[],
  { key, max }: { key: string; max: number },
): unknown[] {
  const index = (list: unknown) =>
    new Map(
      (Array.isArray(list) ? list : [])
        .filter(isRecord)
        .map((item) => [item[key] ?? item.id, item]),
    );
  const was = index(base);
  const mine = index(local);
  const theirs = index(server);
  const kept = [...mine].flatMap(([id, item]) => {
    const other = theirs.get(id);
    if (other) return [merge(was.get(id), item, other)];
    // На сервере элемента нет: там его удалили, а здесь не трогали — уходит.
    return was.has(id) && same(was.get(id), item) ? [] : [item];
  });
  const added = [...theirs]
    .filter(([id]) => !mine.has(id) && !was.has(id))
    .map(([, item]) => item);
  // Сверх предела сервер не примет: своё остаётся первым.
  return [...kept, ...added].slice(0, max);
}

// Своё изменённое поле побеждает, нетронутое берётся с сервера; список без
// ключа — целиком.
function merge(
  base: unknown,
  local: unknown,
  server: unknown,
  path = '',
): unknown {
  if (same(base, local)) return server;
  const keyed = KEYED[path];
  if (keyed && Array.isArray(local) && Array.isArray(server))
    return mergeList(base, local, server, keyed);
  if (!isRecord(local) || !isRecord(server)) return local;
  const from = isRecord(base) ? base : {};
  const out: Record<string, unknown> = {};
  for (const key of new Set([...Object.keys(server), ...Object.keys(local)])) {
    const value = merge(
      from[key],
      local[key],
      server[key],
      path ? `${path}.${key}` : key,
    );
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
