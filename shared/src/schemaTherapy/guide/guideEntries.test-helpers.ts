// Обход записей справочника для сверок и близость текста к книгам: длинные кавычки, общие с цитатами карт 8-граммы.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../kb/kbFs.test-helpers';
import {
  buildConcernGuides,
  buildModeGuides,
  buildPhaseGuides,
  buildProposedModeGuides,
  buildSchemaDomainGuides,
  buildTechniqueGuides,
  needGuides,
  practiceNotes,
} from './index';
import type { Tr } from './types';

export const GRAM = 8;
export const MAX_QUOTE_WORDS = 15;
const QUOTE = /«([^«»]+)»/g;

/** Слова без регистра, «ё» и меток источников; формы обращения остаются разными словами. */
export function words(text: string): string[] {
  const plain = text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/\[[^[\]]*\]/g, ' ');
  return plain.match(/[а-яa-z0-9]+/g) ?? [];
}

function grams(text: string): string[] {
  const w = words(text);
  const out: string[] = [];
  for (let i = 0; i + GRAM <= w.length; i++)
    out.push(w.slice(i, i + GRAM).join(' '));
  return out;
}

/** Кавычки «…» длиннее `max` слов: так выглядит реплика, перенесённая из книги целиком. */
export function longQuotes(text: string, max = MAX_QUOTE_WORDS): string[] {
  return [...text.matchAll(QUOTE)]
    .map((m) => m[1].trim())
    .filter((q) => q.split(/\s+/).length > max);
}

/** 8-граммы всех кавычек текста карты книги. */
export function quoteGrams(mapText: string): Set<string> {
  return new Set([...mapText.matchAll(QUOTE)].flatMap((m) => grams(m[1])));
}

/** 8-граммы текста, которые есть среди цитат карт. */
export function sharedGrams(text: string, quoted: Set<string>): string[] {
  return [...new Set(grams(text).filter((g) => quoted.has(g)))];
}

/** 8-граммы цитат всех карт `docs/guide-sources/` (README — полка, не карта). */
export function mapQuoteGrams(): Set<string> {
  const dir = join(ROOT, 'docs/guide-sources');
  const all = new Set<string>();
  for (const file of readdirSync(dir))
    if (file.endsWith('.md') && file !== 'README.md')
      for (const g of quoteGrams(readFileSync(join(dir, file), 'utf8')))
        all.add(g);
  return all;
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null;
const isEntry = (v: unknown): v is Obj =>
  isObj(v) && !Array.isArray(v) && typeof v.sources === 'string';

export interface GuideField {
  /** Запись и поле: «suicidal_thoughts.more». */
  key: string;
  text: string;
}

export interface GuideEntry {
  name: string;
  sources: string;
  fields: GuideField[];
}

/** Запись со строками по полям верхнего уровня; вложенная запись (схема в домене) — отдельная. */
function toEntry(entry: Obj): GuideEntry {
  const name =
    [entry.id, entry.modeId, entry.schemaId, entry.needId, entry.title].find(
      (x): x is string => typeof x === 'string',
    ) ?? '';
  const strings = (v: unknown): string[] =>
    typeof v === 'string'
      ? [v]
      : isObj(v) && !isEntry(v)
        ? Object.values(v).flatMap(strings)
        : [];
  const fields = Object.entries(entry)
    .filter(([field]) => field !== 'sources')
    .flatMap(([field, v]) =>
      strings(v).map((text) => ({ key: `${name}.${field}`, text })),
    );
  return { name, sources: String(entry.sources), fields };
}

function entriesIn(v: unknown): Obj[] {
  if (!isObj(v)) return [];
  return [...(isEntry(v) ? [v] : []), ...Object.values(v).flatMap(entriesIn)];
}

/** Все записи справочника в одной форме обращения. */
export function guideEntries(tr: Tr): GuideEntry[] {
  return entriesIn([
    buildModeGuides(tr),
    buildProposedModeGuides(tr),
    buildSchemaDomainGuides(tr),
    buildTechniqueGuides(tr),
    practiceNotes(tr),
    buildConcernGuides(tr),
    buildPhaseGuides(tr),
    needGuides(),
  ]).map(toEntry);
}

/** Все текстовые поля всех записей. */
export const guideFields = (tr: Tr): GuideField[] =>
  guideEntries(tr).flatMap((e) => e.fields);

/** Поля в обеих формах обращения: книга обращается иначе, чем справочник по умолчанию. */
export function guideFieldsBothForms(): GuideField[] {
  return [...guideFields((ty) => ty), ...guideFields((_ty, vy) => vy)];
}

/** Счётчик «ключ → сколько разных находок», ключи по алфавиту. */
export function countByKey(found: [string, string][]): Record<string, number> {
  const sets = new Map<string, Set<string>>();
  for (const [key, item] of found)
    sets.set(key, (sets.get(key) ?? new Set()).add(item));
  return Object.fromEntries(
    [...sets]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, s]) => [k, s.size]),
  );
}
