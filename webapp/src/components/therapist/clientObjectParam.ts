// Открытый объект карточки в адресе: запись сессии (`?session=`), пункт плана (`?item=`),
// карта (`?map=`), задание (`?task=`) — ссылка и перезагрузка ведут к нему. Вкладка — в пути (clientTabRoute.ts); смена вкладки снимает параметр.
import { useLocation, useNavigate } from 'react-router-dom';
import { parseClientRef } from '../../../../shared/src/utils/clientRef';
import type { ClientTab } from './clientSheetTypes';
import { clientCardPath } from './clientTabRoute';
import { keepLayoutSearch } from './plan/keepLayoutSearch';

export type CardObjectParam = 'session' | 'item' | 'map' | 'task';

/** Вкладка → параметр её объекта; у остальных вкладок объекта в адресе нет. */
export const TAB_OBJECT: Partial<Record<ClientTab, CardObjectParam>> = { sessions: 'session', plan: 'item', mode_map: 'map', tasks: 'task' };

const ID = /^[1-9]\d{0,15}$/;

/** id объекта из строки запроса; имя сверяется целиком (правило №14), нет или не число — null. */
export function objectIdFromSearch(search: string, name: CardObjectParam): number | null {
  const m = search.match(new RegExp(`(?:^|[?&])${name}=([^&#]*)`));
  return m && ID.test(m[1]) ? Number(m[1]) : null;
}

/** Строка запроса с объектом `id` (null — без него); прочие параметры остаются. */
export function withObjectId(search: string, name: CardObjectParam, id: number | null): string {
  const p = new URLSearchParams(search);
  if (id === null) p.delete(name); else p.set(name, String(id));
  const s = p.toString();
  return s ? `?${s}` : '';
}

/** id объекта из адреса и его запись без новой строки истории («Назад» — по-прежнему из карточки). */
export function useCardObjectId(name: CardObjectParam): [number | null, (id: number | null) => void] {
  const { pathname, search, state } = useLocation();
  const navigate = useNavigate();
  const set = (id: number | null) => {
    const next = withObjectId(search, name, id);
    if (next !== search) navigate({ pathname, search: next }, { replace: true, state });
  };
  return [objectIdFromSearch(search, name), set];
}

/** Адрес вкладки `tab` с объектом `id` у карточки из `pathname`; не карточка или у вкладки нет объекта — null. */
export function cardObjectHref(pathname: string, search: string, tab: ClientTab, id: number): { pathname: string; search: string } | null {
  const ref = pathname.match(/^\/cabinet\/([^/]+)/)?.[1];
  const name = TAB_OBJECT[tab];
  if (!ref || !name || !parseClientRef(ref)) return null;
  return { pathname: clientCardPath(ref, tab), search: withObjectId(keepLayoutSearch(search), name, id) };
}

/**
 * Переход на вкладку сразу с объектом — из обработчика, вместе с setClientTab: смена вкладки
 * в эффекте пишет адрес без объекта, а здесь путь уже совпадает и эффект его не трогает.
 */
export function useOpenCardObject(): (tab: ClientTab, id: number) => void {
  const { pathname, search, state } = useLocation();
  const navigate = useNavigate();
  return (tab, id) => {
    const to = cardObjectHref(pathname, search, tab, id);
    if (to) navigate(to, { replace: true, state });
  };
}
