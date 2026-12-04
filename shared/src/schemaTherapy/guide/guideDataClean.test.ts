// Сверка данных справочника (#1843): `goal` без точки, `sources` через «,», одно имя на книгу,
// книга каждой метки из текста записи есть в её `sources`.
import { describe, it, expect } from 'vitest';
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
import { citationLabels, citedSources, GUIDE_SOURCES } from './sources';
import type { Tr } from './types';

const ty: Tr = (t) => t;
type Obj = Record<string, unknown>;
type Entry = Obj & { sources: string };

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null;
/** Запись справочника — объект со строкой `sources`. */
const isEntry = (v: unknown): v is Entry =>
  isObj(v) && !Array.isArray(v) && typeof v.sources === 'string';

const all: unknown = [
  buildModeGuides(ty),
  buildSchemaDomainGuides(ty),
  buildTechniqueGuides(ty),
  practiceNotes(ty),
  buildConcernGuides(ty),
  buildPhaseGuides(ty),
  needGuides(),
];

function collect<T>(v: unknown, pick: (o: Obj) => T[]): T[] {
  if (!isObj(v)) return [];
  return [...pick(v), ...Object.values(v).flatMap((x) => collect(x, pick))];
}
const entries = collect(all, (o) => (isEntry(o) ? [o] : []));
const goals = collect(all, (o) => (typeof o.goal === 'string' ? [o.goal] : []));

/** Текст записи без `sources` и без вложенных записей (схемы внутри домена — свои записи). */
function bodyText(v: unknown, top = true): string[] {
  if (typeof v === 'string') return [v];
  if (!isObj(v) || (!top && isEntry(v))) return [];
  return Object.entries(v)
    .filter(([k]) => !(top && k === 'sources'))
    .flatMap(([, x]) => bodyText(x, false));
}

const name = (e: Entry): string =>
  [e.id, e.modeId, e.schemaId, e.needId, e.title].find(
    (x): x is string => typeof x === 'string',
  ) ?? e.sources;

/** Разделитель в `sources` — только «, »: без «;», без точки перед меткой и в конце строки. */
function sourcesSeparatorOk(sources: string): boolean {
  const s = sources.replace(/\[[^[\]]+\]/g, '¤');
  return !/;|¤(?!, |$)|\.\s*¤|\.$/.test(s);
}

describe('данные справочника приведены к одному виду', () => {
  it('записи и цели собраны', () => {
    expect(entries.length).toBeGreaterThan(250);
    expect(goals.length).toBeGreaterThan(50);
  });

  it('`goal` не заканчивается точкой', () => {
    expect(goals.filter((g) => /\.\s*$/.test(g))).toEqual([]);
  });

  it('проверка разделителя ловит «;», точку и пробел между метками', () => {
    expect(sourcesSeparatorOk('[Янг, гл. 1], [Хис, гл. 2]')).toBe(true);
    expect(sourcesSeparatorOk('Linehan M. DBT, 2015, [Янг, гл. 1]')).toBe(true);
    expect(sourcesSeparatorOk('[Янг, гл. 1]; [Хис, гл. 2]')).toBe(false);
    expect(sourcesSeparatorOk('[Янг, гл. 1] [Хис, гл. 2]')).toBe(false);
    expect(sourcesSeparatorOk('[Янг, гл. 1]. [Хис, гл. 2]')).toBe(false);
    expect(sourcesSeparatorOk('DBT, 2015. [Янг, гл. 1]')).toBe(false);
    expect(sourcesSeparatorOk('[Янг, гл. 1], [Хис, гл. 2].')).toBe(false);
  });

  it('`sources` разделены запятой', () => {
    expect(
      entries.filter((e) => !sourcesSeparatorOk(e.sources)).map(name),
    ).toEqual([]);
  });

  it('у книги одно имя: метка — ключ полки, не другое написание', () => {
    const aliases = new Set(GUIDE_SOURCES.flatMap((s) => s.aliases ?? []));
    const text = collect(all, (o) =>
      Object.values(o).filter((x): x is string => typeof x === 'string'),
    ).join('\n');
    expect(citationLabels(text).filter((l) => aliases.has(l))).toEqual([]);
  });

  it('метка страницы книги («бокс 13.3», «табл. 6.1», «рис.», «прил.») живёт только в квадратных скобках', () => {
    const PAGE_MARK =
      /(^|[^а-яё])(бокс(ы|а|е)?\s+\d|(табл|рис|прил)\.\s*[\dA-ZА-ЯЁ])/i;
    expect(PAGE_MARK.test('Стулья, бокс 13.3: вместе')).toBe(true);
    expect(PAGE_MARK.test('бой подушками, бокс. Чужого')).toBe(false);
    const leaked = entries.flatMap((e) =>
      bodyText(e)
        .map((t) => t.replace(/\[[^[\]]+\]/g, ''))
        .filter((t) => PAGE_MARK.test(t))
        .map((t) => `${name(e)}: ${t.slice(0, 60)}`),
    );
    expect(leaked).toEqual([]);
  });

  it('в тексте записи нет сырого id (латиницей через «_») — запись называют по имени', () => {
    const raw = entries.flatMap((e) =>
      bodyText({
        ...e,
        id: '',
        modeIds: [],
        schemaIds: [],
        techniques: [],
        noteIds: [],
        needIds: [],
        concernIds: [],
      })
        .filter((t) => /[а-яё]/i.test(t) && /\b[a-z]+_[a-z_]+\b/.test(t))
        .map((t) => `${name(e)}: ${t.match(/\b[a-z]+_[a-z_]+\b/)![0]}`),
    );
    expect(raw).toEqual([]);
  });

  it('в тексте нет висячего тире перед точкой («Начало — .»)', () => {
    const dangling = entries.flatMap((e) =>
      bodyText(e)
        .filter((t) => /—\s*[.,;:]/.test(t))
        .map((t) => `${name(e)}: ${t.slice(0, 60)}`),
    );
    expect(dangling).toEqual([]);
  });

  it('в тексте нет следа правки («Прежняя запись», «в прежней версии», «Было:»)', () => {
    const TRACE =
      /прежняя запись|в прежней версии|ранее здесь|в старой версии|(^|[.!?]\s+)Было:/i;
    expect(TRACE.test('Прежняя запись: открыто поощрять')).toBe(true);
    expect(TRACE.test('Боли не было: клиент рос один')).toBe(false);
    const traces = entries.flatMap((e) =>
      bodyText(e)
        .filter((t) => TRACE.test(t))
        .map((t) => `${name(e)}: ${t.slice(0, 60)}`),
    );
    expect(traces).toEqual([]);
  });

  it('книга каждой метки из текста записи есть в её `sources`', () => {
    const missing = entries.flatMap((e) => {
      const listed = new Set(citedSources(e.sources).map((s) => s.key));
      return citedSources(bodyText(e).join('\n'))
        .filter((s) => !listed.has(s.key))
        .map((s) => `${name(e)}: ${s.key}`);
    });
    expect(missing).toEqual([]);
  });

  it('в записи нет пустого массива: поле без значений не пишут вовсе', () => {
    // Короткий раздел режима SMI-3 (работа — в разделе схемы, переход в «Связано»): обязательные по типу
    // techniques и betweenSessions пусты; у остальных неофициальных режимов правило общее.
    const short = (o: object) =>
      'sources' in o &&
      String(o.sources).startsWith('[Мамали, 2026]') &&
      'techniques' in o &&
      Array.isArray(o.techniques) &&
      o.techniques.length === 0;
    const proposed = collect(buildProposedModeGuides(ty), (o) =>
      isEntry(o)
        ? [short(o) ? { ...o, techniques: 1, betweenSessions: 1 } : o]
        : [],
    );
    const empty = [...entries, ...proposed].flatMap((e) =>
      Object.entries(e)
        .filter(([, v]) => Array.isArray(v) && v.length === 0)
        .map(([k]) => `${name(e)}.${k}`),
    );
    expect(empty).toEqual([]);
  });
});
