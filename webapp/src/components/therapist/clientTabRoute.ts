// Вкладки кабинета живут в адресе (владелец, 2026-11): перезагрузка и ссылка
// открывают ту же вкладку. Карточка клиента — /cabinet/<код>/<слаг> («Обзор» —
// без слага). Единственное место, где
// живёт соответствие вкладки и слага; синхронизация с состоянием карточки —
// useClientTabRoute, часть адреса с клиентом — shared/src/utils/clientRef.
import type { ClientTab } from './clientSheetTypes';
import { parseClientRef } from '../../../../shared/src/utils/clientRef';

export type TopTab = 'overview' | 'sessions' | 'tasks' | 'case' | 'client_notes';

/** Вкладка первого ряда: концептуализация, план, карты и тест живут внутри «Схем и плана». */
export function topTabOf(tab: ClientTab): TopTab {
  return tab === 'overview' || tab === 'sessions' || tab === 'tasks' || tab === 'client_notes' ? tab : 'case';
}

const SLUG: Record<ClientTab, string> = {
  overview: '', concept: 'concept', plan: 'plan', mode_map: 'maps', sessions: 'sessions',
  tasks: 'tasks', ysq: 'schemas', client_notes: 'notes',
};

/** Адрес убранной доски «Задания»: остался в закладках и старых уведомлениях, ведёт на список. */
export const LEGACY_TASKS_PATH = '/cabinet/tasks';

export function slugOfTab(tab: ClientTab): string {
  return SLUG[tab];
}

/** Слаг из адреса → вкладка; пустой и неизвестный — null (карточка откроется на «Обзоре»). */
export function tabFromSlug(slug: string | undefined | null): ClientTab | null {
  if (!slug) return null;
  return (Object.keys(SLUG) as ClientTab[]).find((t) => SLUG[t] === slug) ?? null;
}

/** Адрес карточки: ref (код или id) + слаг вкладки. */
export function clientCardPath(ref: string, tab: ClientTab): string {
  const slug = slugOfTab(tab);
  return '/cabinet/' + ref + (slug ? '/' + slug : '');
}

/** Вкладка карточки из адреса /cabinet/<ref>/<слаг>; не карточка или без слага — null. */
export function clientTabFromPath(pathname: string): ClientTab | null {
  const m = pathname.match(/^\/cabinet\/([^/]+)\/([^/]+)$/);
  return m && parseClientRef(m[1]) ? tabFromSlug(m[2]) : null;
}

/** Адрес — список клиентов. */
export function isClientListPath(pathname: string): boolean {
  return pathname === '/cabinet';
}
