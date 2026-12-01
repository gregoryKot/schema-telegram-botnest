/**
 * Полка книг «Справочника»: метка в квадратных скобках → книга. Ссылка вида
 * «[Кембридж, гл. 8]» обязана вести на полку (сверка — sources.test.ts);
 * ссылка с годом («[Линехан, 1993]») — библиография без полки; статья с полки — «[Филипсен, 2017]».
 * Новая книга — строка здесь; как книга попадает в справочник —
 * навык .claude/skills/book-to-guide/. `title` ставится только сверенный с книгой.
 */
import { MORE_SOURCES } from './sourcesArticles';

export interface GuideSource {
  /** Метка, которой книгу цитируют в тексте. */
  key: string;
  /** Другие написания той же метки. */
  aliases?: string[];
  /** Авторы или редакторы. */
  author?: string;
  /** Название и год издания; нет — на листе остаётся одна метка. */
  title?: string;
}

export const GUIDE_SOURCES: GuideSource[] = [
  {
    key: 'Кембридж',
    author:
      'R. Brockman, S. Simpson, C. Hayes, R. van der Wijngaart, M. Smout (ред.)',
    title: 'The Cambridge Guide to Schema Therapy, 2023',
  },
  {
    key: 'Арнтц',
    aliases: ['Арнц и Якоб'],
    author: 'A. Arntz, G. Jacob',
    title: 'Schema Therapy in Practice, 2013',
  },
  {
    key: 'Арнтц ПРЛ',
    aliases: ['Арнц и ван Гендерен'],
    author: 'А. Арнц, Х. ван Гендерен',
    title: 'Схема-терапия пограничного расстройства личности, 2-е изд., 2021',
  },
  {
    key: 'Янг',
    aliases: ['Янг, Клоско, Вайсхаар'],
    author: 'Дж. Янг, Дж. Клоско, М. Вайсхаар',
    title: 'Схема-терапия. Практическое руководство, 2020 (оригинал — 2003)',
  },
  {
    key: 'Янг-Клоско',
    author: 'Дж. Янг, Дж. Клоско',
    title:
      'Прочь из замкнутого круга! Как оставить проблемы в прошлом и впустить в свою жизнь счастье, 2019 (оригинал — 1993)',
  },
  {
    key: 'Рафаэли',
    author: 'Э. Рафаэли, Д. Ф. Бернштейн, Дж. Янг',
    title: 'Схема-терапия. Отличительные особенности, 2021 (оригинал — 2011)',
  },
  {
    key: 'Симпсон',
    author: 'С. Симпсон, Э. Смит (ред.)',
    title:
      'Схема-терапия в лечении расстройств пищевого поведения, 2022 (ориг. 2019)',
  },
  {
    key: 'Келлогг',
    author: 'С. Келлогг',
    title: 'Техника «пустого стула» как механизм изменений, 2021 (ориг. 2015)',
  },
  {
    key: 'Хис',
    author: 'Дж. Хис, Х. Стартап',
    title: 'Креативные методы в схема-терапии',
  },
  {
    key: 'Рёдигер',
    author: 'Э. Рёдигер, Б. А. Стивенс, Р. Брокман',
    title: 'Контекстуальная схема-терапия',
  },
  {
    key: 'Симеоне-ДиФранческо',
    author: 'К. Симеоне-ДиФранческо, Э. Редигер, Б. А. Стивенс',
    title:
      'Схема-терапия супружеских пар. Практическое руководство по исцелению отношений, 2017 (оригинал — 2015)',
  },
  {
    key: 'Якоб',
    author: 'Г. Якоб',
    title: 'Не наступай на одни и те же грабли, 2022',
  },
  {
    key: 'Фаррелл',
    author: 'Дж. Фаррелл, Н. Рейсс, А. Шоу',
    title: 'Клиническое руководство по схема-терапии, 2020',
  },
  ...MORE_SOURCES,
  {
    key: 'Луз',
    author: 'К. Луз, П. Грааф, Г. Зарбок, Р. А. Холт',
    title:
      'Схема-терапия для детей и подростков. Практическое руководство, 2021 (оригинал — 2020)',
  },
  {
    key: 'ван Фресвайк',
    author: 'М. ван Фресвайк, Дж. Брурсен, Г. Шуринк',
    title:
      'Осознанность и схема-терапия. Практическое руководство, 2021 (оригинал — 2014)',
  },
  {
    key: 'Хендбук',
    author: 'под ред. М. ван Фресвейка, Дж. Броерсен, М. Надорт',
    title:
      'Руководство по схема-терапии: теория, исследования и практика, 2022 (оригинал — The Wiley-Blackwell Handbook of Schema Therapy, 2012)',
  },
  {
    key: 'Сборник исследований',
    title:
      'Research Articles on Schema Therapy in Major Scientific Journals, 1992–2018',
  },
];

const BY_LABEL = new Map(
  GUIDE_SOURCES.flatMap((s) =>
    [s.key, ...(s.aliases ?? [])].map((label) => [label, s] as const),
  ),
);

const YEAR = /\b(19|20)\d{2}\b/;

/** Метки полки в тексте по порядку появления, без повторов; ссылка с годом не с полки пропускается. */
export function citationLabels(text: string): string[] {
  const labels = new Set<string>();
  for (const [, inner] of text.matchAll(/\[([^[\]]+)\]/g)) {
    for (const part of inner.split(';')) {
      const alias = [...BY_LABEL.keys()].find(
        (l) =>
          l.includes(',') &&
          /^(,|$)/.test(part.trim().slice(l.length)) &&
          part.trim().startsWith(l),
      );
      if (!alias && YEAR.test(part)) continue;
      const label = alias ?? part.split(',')[0].trim();
      if (label) labels.add(label);
    }
  }
  return [...labels];
}

/** Книги полки, на которые ссылается текст; незнакомая метка пропускается. */
export function citedSources(text: string): GuideSource[] {
  const found = new Set<GuideSource>();
  for (const label of citationLabels(text)) {
    const source = BY_LABEL.get(label);
    if (source) found.add(source);
  }
  return [...found];
}
