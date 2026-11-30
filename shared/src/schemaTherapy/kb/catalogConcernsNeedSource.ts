// Запросы каталога-цели, для которых на полке guide/sources.ts нет профильной книги:
// материал по абзацам — в docs/guide-sources/README.md, нужная книга — в поле book.
import type { CatalogTopic } from './catalog';

export const CONCERNS_NEED_SOURCE: readonly CatalogTopic[] = [
  {
    id: 'chronic_somatic',
    title: 'Хронические и соматические жалобы, хроническая боль',
    status: 'needs_source',
    book: 'руководство по схема-терапии хронической боли и соматоформных расстройств (подобрать); исследования ранних схем при хронической боли — Saariaho и соавт.',
  },
  {
    id: 'older_adults',
    title: 'Пожилые клиенты',
    status: 'needs_source',
    book: 'Videler, van Alphen и соавт. — схема-терапия расстройств личности в позднем возрасте (групповая программа, Int Psychogeriatr, 2014); профильное руководство подобрать',
  },
];
