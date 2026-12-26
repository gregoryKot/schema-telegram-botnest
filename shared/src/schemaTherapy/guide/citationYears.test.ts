// Ссылки «[Автор, год]» в тексте справочника (аудит 2026-12, C-3, C-4): формат, сверка с полкой
// и с `sources` записи; запись без единой ссылки в тексте — красное.
import { describe, it, expect } from 'vitest';
import { guideEntries } from './guideEntries.test-helpers';
import { GUIDE_SOURCES } from './sources';

/**
 * Исследование названо по книге из `sources`, своей строки в `sources` у него нет: запись → число
 * таких ссылок. Только убывает: дописал библиографию в `sources` — опусти число.
 */
const VIA_BOOK: Record<string, number> = {
  bpd: 12,
  protocols: 3,
  self_disclosure: 1,
  techniques_timeline: 1,
};

const SHELF = GUIDE_SOURCES.flatMap((s) => [s.key, ...(s.aliases ?? [])]);
const PARTICLE = '(?:(?:de|van|der|den) )';
const NAME = String.raw`${PARTICLE}*\p{Lu}[\p{L}-]+(?: ${PARTICLE}+\p{Lu}[\p{L}-]+)?`;
/** «Фамилия[, и, & Фамилия][ и соавт.| et al.], год[, гл. N | с. N]». */
const FORMAT = new RegExp(
  String.raw`^${NAME}(?:(?:, | и | & )${NAME})*(?: и соавт\.| et al\.)?, (?:19|20)\d{2}(?:, (?:гл|с)\. [\dIVX][^,]*)?$`,
  'u',
);

/** Ссылки с годом не с полки: части квадратных скобок через «;». */
export function yearCitations(text: string): string[] {
  return [...text.matchAll(/\[([^[\]]+)\]/g)]
    .flatMap((m) => m[1].split(';').map((p) => p.trim()))
    .filter(
      (p) =>
        /\b(?:19|20)\d{2}\b/.test(p) &&
        !SHELF.some((k) => p === k || p.startsWith(`${k},`)),
    );
}

/** Что не так со ссылкой; пусто — в порядке. */
export function citationProblem(part: string, sources: string): string {
  if (!FORMAT.test(part)) return 'формат не «Автор, год»';
  const [author, year] = [part.split(',')[0], part.match(/(?:19|20)\d{2}/)![0]];
  const sameAuthor = SHELF.filter((k) => k.startsWith(`${author}, `));
  if (sameAuthor.length)
    return `на полке у автора другой год: ${sameAuthor.join('; ')}`;
  if (!sources.includes(year)) return `года ${year} нет в sources записи`;
  const surname = author.split(/ & | и | et al\.| и соавт\./)[0];
  if (
    /^[A-Za-z]/.test(surname) &&
    !new RegExp(`${surname}[^;\\]]*${year}`, 'u').test(sources)
  )
    return `строки «${surname} … ${year}» нет в sources записи`;
  return '';
}

describe('разбор ссылок с годом', () => {
  const sources =
    'Linehan M. M. DBT Skills Training Manual. Guilford Press, 2015. de Klerk N. Title, 2015; Arntz A., Weertman A. Title, 2015; Boterhoven de Haan K., Lee C. Title, 2015';

  it('верная ссылка проходит: один автор, двое, «и соавт.», «et al.», глава', () => {
    for (const part of [
      'Линехан, 2015',
      'Бейтман и Фонаги, 2015, гл. 6',
      'Хейс и соавт., 2015',
      'de Klerk et al., 2015',
      'Arntz & Weertman, 2015',
      'Boterhoven de Haan, Lee, 2015',
    ])
      expect(citationProblem(part, sources)).toBe('');
  });

  it('краснеет: формат, год мимо полки, год или латинский автор мимо sources', () => {
    expect(citationProblem('Линехан 2015', sources)).toMatch(/формат/);
    expect(citationProblem('см. Линехан, 2015', sources)).toMatch(/формат/);
    expect(citationProblem('Видлер, 2017', 'Videler, 2017')).toMatch(
      /на полке/,
    );
    expect(citationProblem('Линехан, 1993', sources)).toMatch(/нет в sources/);
    expect(citationProblem('Nadort et al., 2015', sources)).toMatch(
      /нет в sources/,
    );
  });

  it('ссылка с полки и метка без года — не ссылка с годом', () => {
    expect(
      yearCitations(
        '[Видлер, 2016], [Янг, гл. 9; Линехан, 1993, гл. 9], [Эдвардс, 2022, с. 4]',
      ),
    ).toEqual(['Линехан, 1993, гл. 9']);
  });
});

describe('ссылки в тексте записей', () => {
  const entries = guideEntries((ty) => ty);

  const problems = entries.flatMap((e) =>
    [...new Set(yearCitations(e.fields.map((f) => f.text).join('\n')))]
      .map((part) => ({
        name: e.name,
        part,
        problem: citationProblem(part, e.sources),
      }))
      .filter((x) => x.problem),
  );
  const viaBook = (x: { problem: string }) =>
    x.problem.includes('нет в sources');

  it('каждая ссылка с годом — «Автор, год» и не спорит с полкой', () => {
    expect(
      problems
        .filter((x) => !viaBook(x))
        .map((x) => `${x.name}: [${x.part}] — ${x.problem}`),
    ).toEqual([]);
  });

  it('ссылок на исследование без строки в `sources` записи не больше, чем в списке', () => {
    const counts: Record<string, number> = {};
    for (const x of problems.filter(viaBook))
      counts[x.name] = (counts[x.name] ?? 0) + 1;
    expect(counts).toEqual(VIA_BOOK);
  });

  it('в тексте каждой записи есть хотя бы одна ссылка', () => {
    const bare = entries
      .filter((e) => !e.fields.some((f) => /\[[^[\]]+\]/.test(f.text)))
      .map((e) => e.name);
    expect(bare).toEqual([]);
  });
});
