/**
 * Сверка (правило №4): подписи групп режимов и доменов на экране совпадают с
 * docs/TERMINOLOGY.md — иначе «режим → группа» из правила №29 не сходится с продуктом.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MODE_GROUPS } from './modeGroups';
import { PROPOSED_MODES } from './modeProposed';
import { SCHEMA_DOMAINS } from './schemaDomains';

const DOC = readFileSync(
  join(__dirname, '../../../../docs/TERMINOLOGY.md'),
  'utf8',
);

/** Строки таблицы под заголовком: ячейки без шапки и разделителя. */
function tableAfter(heading: string): string[][] {
  const start = DOC.indexOf(heading);
  expect(start, heading).toBeGreaterThanOrEqual(0);
  const rows: string[][] = [];
  let inTable = false;
  for (const line of DOC.slice(start).split('\n').slice(1)) {
    if (line.startsWith('|')) {
      inTable = true;
      rows.push(
        line
          .split('|')
          .slice(1, -1)
          .map((c) => c.trim()),
      );
    } else if (inTable) break;
  }
  return rows.slice(2);
}

const docGroups = new Set(
  tableAfter('## Режимы проявления схем').map((r) => r[0]),
);
const labels = tableAfter('### Подписи групп в интерфейсе');
const domainCells = tableAfter('## Ранние дезадаптивные схемы')
  .map((r) => r[0])
  .filter(Boolean);

describe('TERMINOLOGY.md ↔ подписи на экране', () => {
  it('у каждой группы modeGroups.ts есть строка подписи, лишних строк нет', () => {
    expect(labels.map((r) => r[0]).sort()).toEqual(
      MODE_GROUPS.map((g) => g.group).sort(),
    );
  });

  it.each(labels.map((r) => [r[0], r[1]]))(
    '«%s» ведёт к группам документа',
    (_label, groups) => {
      for (const g of groups.split('; '))
        expect(docGroups.has(g), g).toBe(true);
    },
  );

  it.each(SCHEMA_DOMAINS.map((d) => [d.domain]))(
    'домен «%s» — вариант из таблицы схем',
    (name) => {
      expect(
        domainCells.some((cell) => cell.split(' или ').includes(name)),
      ).toBe(true);
    },
  );
});

/** Имена из абзаца «Предложенные режимы справочника»: общее слово («Ребёнок», «Критик») стоит раз в конце перечня. */
function docProposedNames(): string[] {
  const from = DOC.indexOf('modeProposed.ts`): ');
  const to = DOC.indexOf('. Перевод — проектный');
  expect(from >= 0 && to > from, 'абзац предложенных режимов').toBe(true);
  return DOC.slice(DOC.indexOf(': ', from) + 2, to)
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .split(';')
    .flatMap((part) => part.slice(part.indexOf(' — ') + 1).split(','))
    .map((name) => name.replace(/^[^А-ЯЁ]*/, '').trim())
    .filter(Boolean);
}

describe('TERMINOLOGY.md ↔ реестр предложенных режимов', () => {
  const names = PROPOSED_MODES.map((p) => p.name);
  const doc = docProposedNames();
  const full = (short: string) =>
    [short, `${short} Ребёнок`, `${short} Критик`].some((n) =>
      names.includes(n),
    );

  it.each(names.map((n) => [n]))('режим «%s» назван в документе', (name) => {
    const short = name.replace(/ (Ребёнок|Критик)$/, '');
    expect(
      doc.some(
        (d) =>
          d === name ||
          d.split(' и ').some((part) => part === short || part === name),
      ),
    ).toBe(true);
  });

  it('в документе нет режима, которого нет в реестре', () => {
    const extra = doc.filter(
      (d) => !full(d) && !d.split(' и ').every((part) => full(part)),
    );
    expect(extra).toEqual([]);
  });
});
