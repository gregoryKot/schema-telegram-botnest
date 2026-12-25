import type { ReferenceItem } from './guideReferenceModel';
import { bodyKey, type ReferenceBody } from './guideReferenceBody';
import { snippet } from '../../../../shared/src/search/snippet';
import { nameCovered, nameHas } from './guideReferenceName';
import { findTerm, type QueryTerm } from '../../../../shared/src/search/searchQuery';
import { searchPhraseWords } from '../../../../shared/src/schemaTherapy/searchPhrases';

// Вес листа в выдаче «Справочника»: слово в названии листа (или вопрос словами терапевта — searchPhrases) весит больше,
// чем в подписи группы, а та — больше, чем в тексте; название, покрытое запросом целиком, — выше всех.
// В тексте ищутся слова от трёх букв — иначе подходит всё.
const MIN_BODY_WORD = 3;
const WEIGHT = { name: 3, title: 2, body: 1, wholeName: 3 };

/** Совпадение листа с запросом: вес без текста и слова, которые нашлись только в тексте. */
export interface ItemMatch { item: ReferenceItem; base: number; inBody: QueryTerm[]; phrase: boolean }
export interface ReferenceQuery { text: string; terms: QueryTerm[] }

/** Что в листе подошло запросу и кусок текста под название; ничего не подошло — null. */
export function matchItem(item: ReferenceItem, title: string, { text, terms }: ReferenceQuery, body?: ReferenceBody): ItemMatch | null {
  const phrase = searchPhraseWords(item.kind, item.id, text);
  let base = phrase > 0 ? phrase * WEIGHT.name + WEIGHT.wholeName : 0;
  let sub: string | undefined;
  const inBody: QueryTerm[] = [];
  let named = 0;
  for (const term of terms) {
    if (nameHas(item, term)) { named += WEIGHT.name; continue; }
    if (findTerm(title, term, false)) { named += WEIGHT.title; continue; }
    if (term.word.length < MIN_BODY_WORD) continue;
    for (const paragraph of body?.get(bodyKey(item)) ?? []) {
      const found = findTerm(paragraph, term);
      if (!found) continue;
      inBody.push(term);
      sub ??= snippet(paragraph, found);
      break;
    }
  }
  if (nameCovered(item, terms, MIN_BODY_WORD)) named += WEIGHT.wholeName;
  base = Math.max(base, named);
  if (base === 0 && inBody.length === 0) return null;
  // Лист узнан по вопросу: своя суть под названием полезнее случайного куска текста.
  return { item: sub === undefined || phrase > 0 ? item : { ...item, sub }, base, inBody, phrase: phrase > 0 };
}

/** Вес слов из текста: редкое слово («обесценивает») говорит о листе больше, чем то, что есть везде («говорит»). */
export function bodyWeights(matches: ItemMatch[], leaves: number): (match: ItemMatch) => number {
  const count = new Map<QueryTerm, number>();
  matches.forEach((m) => m.inBody.forEach((t) => count.set(t, (count.get(t) ?? 0) + 1)));
  const rarity = (t: QueryTerm) => 1 - (count.get(t) ?? 0) / (leaves + 1);
  return (match) => match.inBody.reduce((sum, t) => sum + WEIGHT.body * rarity(t), 0);
}
