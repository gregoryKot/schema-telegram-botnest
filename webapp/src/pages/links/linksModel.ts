// Модель страницы ссылок: строка таблицы — подпись, название, основная ссылка и площадки-зеркала.
// Ссылка без адреса не рисуется; строка без ссылок скрыта.
import type { LinksPageTarget } from '../../../../shared/src/analytics/linksPageTargets';

type Linked = { id: LinksPageTarget; href: string | null };

/** Площадка-зеркало: название — текст ссылки, цель клика своя. */
export interface PlaceLink extends Linked {
  title: 'Telegram' | 'MAX' | 'Threads' | 'ВКонтакте' | 'Дзен';
}

export interface LinkItem {
  /** Серая подпись слева: что это. */
  label: string;
  title: string;
  /** Основная ссылка; без text строка ведёт по ней, с text — ссылка внутри раскрытой строки. null — адреса пока нет. */
  main?: Linked;
  /** Подпись основной ссылки внутри раскрытой строки. */
  cta?: string;
  /** Что открывают площадки, для их доступного имени («… в Telegram»); по умолчанию — название. */
  placesName?: string;
  places?: readonly PlaceLink[];
  /** Абзацы раскрытой строки. */
  text?: readonly string[];
  /** Цитаты-примеры под абзацами. */
  quotes?: readonly string[];
}

type Ready<T extends Linked> = T & { href: string };
export type ReadyLink = Omit<LinkItem, 'main' | 'places'> & { main?: Ready<Linked>; places: Ready<PlaceLink>[] };

const hasHref = <T extends Linked>(l: T): l is Ready<T> => l.href !== null;

/** То, что рисует страница: ссылки с адресом; строка, которой некуда вести, скрыта. */
export const readyLinks = (links: readonly LinkItem[]): ReadyLink[] =>
  links.flatMap((l): ReadyLink[] => {
    const { main, places = [], ...rest } = l;
    const item: ReadyLink = { ...rest, places: places.filter(hasHref) };
    if (main && hasHref(main)) item.main = main;
    return item.main || item.places.length ? [item] : [];
  });

/** Все ссылки строки в порядке показа: основная, затем площадки. */
export const itemLinks = (l: ReadyLink): Ready<Linked>[] => [...(l.main ? [l.main] : []), ...l.places];

/** Строка раскрывается, если ей есть что рассказать или вести она может только площадками. */
export const isFold = (l: ReadyLink): boolean => !l.main || Boolean(l.text?.length);

/** Ключ строки — цель её первой ссылки. */
export const rowKey = (l: ReadyLink): string => itemLinks(l)[0].id;
