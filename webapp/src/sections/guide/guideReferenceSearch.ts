import { runStarts } from '../../../../shared/src/utils/runStarts';
import { REFERENCE_TABS, type Reference, type ReferenceGroup, type ReferenceItem } from './guideReferenceModel';
import type { ReferenceBody } from './guideReferenceBody';
import { parseSearchQuery } from '../../../../shared/src/search/searchQuery';
import { bodyWeights, matchItem } from './guideReferenceRank';
import { isRiskQuery, isRiskSheet } from './guideRiskQuery';

/**
 * Поиск «Справочника» терапевта по названиям и текстам листов во всех разделах (модель — guideReferenceModel.ts).
 * Запрос разбирает parseSearchQuery (служебные слова выпадают, падеж не важен); лист подходит, когда нашлось
 * хотя бы одно слово или вопрос словами терапевта (searchPhrases). Выдача — по убыванию веса, при равном весе —
 * порядок реестра. Соседние строки одной группы идут серией: у серии один лист со знаком у подписи (runStarts); у техник и «Для терапевта» подпись —
 * имя раздела. Пустой запрос и запрос из служебных слов — пустой список.
 */
export interface ReferenceHit {
  /** Ключ группы листа в выдаче: раздел и группа. */
  key: string;
  /** Подпись группы; у листа без группы — имя раздела. */
  title: string;
  /** Имя раздела справочника («Режимы», «Схемы»…). */
  section: string;
  look: ReferenceGroup['look'];
  /** Лист; когда слово нашлось в тексте, `sub` — кусок абзаца. */
  item: ReferenceItem;
  /** Кусок абзаца с найденным словом; совпало только название или подпись — нет. */
  snippet?: string;
  score: number;
  /** Лист узнан по вопросу словами терапевта, а не по названию. */
  phrase?: true;
  /** Лист о суицидальном риске на запрос о нём: стоит первым и в «Справочнике», и в палитре. */
  risk?: true;
}

/** Все листы справочника в порядке реестра, каждый — с подписью группы и именем раздела. */
export function referenceLeaves(ref: Reference): (Pick<ReferenceHit, 'key' | 'title' | 'section' | 'look'> & { item: ReferenceItem })[] {
  return REFERENCE_TABS.flatMap((tab) => ref[tab.id].flatMap((group) => group.items.map((item) => (
    { item, key: `${tab.id}:${group.key}`, title: group.title ?? tab.label, section: tab.label, look: group.look }
  ))));
}

/** Плоская выдача по убыванию веса: ею пользуются список «Справочника» и общий поиск (палитра ⌘K). */
export function rankReference(ref: Reference, query: string, body?: ReferenceBody): ReferenceHit[] {
  const terms = parseSearchQuery(query);
  const risk = isRiskQuery(query);
  const leaves = referenceLeaves(ref);
  const found = leaves.flatMap((leaf) => {
    const match = matchItem(leaf.item, leaf.title, { text: query, terms }, body);
    return match || (risk && isRiskSheet(leaf.item)) ? [{ leaf, match }] : [];
  });
  const bodyWeight = bodyWeights(found.flatMap(({ match }) => match ?? []), leaves.length);
  const hits: ReferenceHit[] = found.map(({ leaf: { item, ...leaf }, match }) => {
    const snippet = match && match.item !== item ? match.item.sub : undefined;
    if (!match || (risk && isRiskSheet(item))) return { ...leaf, item, snippet, score: Infinity, risk: true };
    return { ...leaf, item: match.item, snippet, score: match.base + bodyWeight(match), ...(match.phrase && { phrase: true as const }) };
  });
  return hits.sort((a, b) => b.score - a.score); // сортировка устойчива: при равном весе остаётся порядок реестра
}

/** Сколько листов выдачи видно сразу; остальное — под «Ещё». */
export const SEARCH_SHOWN = 5;

/** Первые `count` листов выдачи и сколько осталось под «Ещё». */
export function topOfSearch(groups: ReferenceGroup[], count = SEARCH_SHOWN): { groups: ReferenceGroup[]; rest: number } {
  let left = count;
  const top = groups.flatMap((group) => {
    const items = group.items.slice(0, left);
    left -= items.length;
    return items.length > 0 ? [{ ...group, items }] : [];
  });
  const size = (list: ReferenceGroup[]) => list.reduce((sum, g) => sum + g.items.length, 0);
  return { groups: top, rest: size(groups) - size(top) };
}

export function searchReference(ref: Reference, query: string, body?: ReferenceBody): ReferenceGroup[] {
  const hits = rankReference(ref, query, body);
  const starts = runStarts(hits.map((h) => h.key));
  const found: ReferenceGroup[] = [];
  const seen = new Map<string, number>();
  hits.forEach(({ key, title, look, item }, i) => {
    if (starts[i]) {
      const n = seen.get(key) ?? 0;
      seen.set(key, n + 1);
      // Группа может встретиться дважды (между её листами встал более точный чужой) — ключ листа остаётся уникальным.
      found.push({ key: n === 0 ? key : `${key}#${n}`, title, look, items: [] });
    }
    found[found.length - 1].items.push(item);
  });
  return found;
}
