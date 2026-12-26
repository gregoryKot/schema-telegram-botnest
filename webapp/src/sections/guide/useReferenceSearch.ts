import { useMemo, useState } from 'react';
import type { Guide } from '../../../../shared/src/therapy/conceptGraph/guideLoader';
import type { Tr } from '../../../../shared/src/needs/types';
import type { Reference } from './guideReferenceModel';
import { searchReference } from './guideReferenceSearch';
import { topOfSearch } from './guideSearchTop';
import { buildReferenceBody } from './guideReferenceBody';
import { buildAnswerSources, referenceAnswer } from './guideReferenceAnswer';

/** Поиск «Справочника»: запрос, найденные группы (первые и «Ещё») и карточка прямого ответа. */
export function useReferenceSearch(texts: Guide, tr: Tr, ref: Reference) {
  const [query, setQuery] = useState('');
  const body = useMemo(() => buildReferenceBody(texts, tr), [texts, tr]);
  const found = useMemo(() => searchReference(ref, query, body), [ref, query, body]);
  const [allFor, setAllFor] = useState(''); // запрос, для которого раскрыли «Ещё»; новый запрос снова показывает первые
  const { groups: top, rest } = useMemo(() => topOfSearch(found, allFor === query ? Infinity : undefined), [found, allFor, query]);
  const sources = useMemo(() => buildAnswerSources(texts, tr), [texts, tr]);
  const answer = useMemo(() => referenceAnswer(ref, sources, query), [ref, sources, query]);
  return { query, setQuery, searching: query.trim() !== '', found, top, rest, answer, showAll: () => setAllFor(query) };
}
