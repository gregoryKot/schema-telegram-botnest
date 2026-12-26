import type { SheetRequest } from './sheets/request';

export type AddressForm = 'ty' | 'vy';

/** Листы, у которых пустой бланк можно открыть по ссылке. own_task — нет: текст задания в адрес не кладём. */
const LINKED = ['belief', 'schema', 'mode', 'letter', 'safe', 'wheel', 'warm', 'phrase', 'flashcard', 'schema_diary', 'mode_diary', 'mode_week', 'gratitude', 'tracker_week'] as const;
type LinkedId = (typeof LINKED)[number];

const isLinked = (id: string | undefined): id is LinkedId => (LINKED as readonly string[]).includes(id ?? '');

/** Разбор адреса бланка; неизвестный лист — null. */
export function sheetFromPath(id: string | undefined, search: URLSearchParams): { request: SheetRequest; form: AddressForm } | null {
  if (!isLinked(id)) return null;
  const form = search.get('form') === 'vy' ? 'vy' : 'ty';
  const of = search.get('of') ?? undefined;
  if (id === 'schema') return { request: { id, schemaId: of }, form };
  if (id === 'mode') return { request: { id, modeId: of }, form };
  return { request: { id } as SheetRequest, form };
}
