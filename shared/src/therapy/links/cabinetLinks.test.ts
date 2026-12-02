// Сверка реестра связей кабинета с кодом: модели Prisma, вкладки карточки, виды справочника, файлы и опись дыр.
// Ручки «добавил — убрал» сверяет отдельный гейт check-undo-parity (правило №31), здесь его не дублируем.
import { describe, expect, it } from 'vitest';
import { GUIDE_ARTICLE_KINDS } from '../../schemaTherapy/guide/address/addressFormat';
import { exists, readText } from '../../schemaTherapy/kb/kbFs.test-helpers';
import {
  CABINET_MODELS,
  CABINET_TABS,
  GUIDE_KIND_LINKS,
  cabinetLinkRules,
  type LinkRule,
} from './cabinetLinks';

const OPIS = 'docs/open/cabinet-links.md';

/** Модели схемы с полем терапевта, которых нет в реестре. */
function missingModels(
  schema: string,
  registry: Readonly<Record<string, unknown>>,
): string[] {
  return [...schema.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)]
    .filter(([, , body]) => /^\s+(therapistId|assignedBy)\s/m.test(body))
    .map(([, name]) => name)
    .filter((name) => !Object.hasOwn(registry, name));
}

/** Ключи вкладок из таблицы SLUG в clientTabRoute.ts. */
function tabKeys(src: string): string[] {
  const block = src.match(/const SLUG[^{]*\{([^}]*)\}/)?.[1] ?? '';
  return [...block.matchAll(/(\w+):/g)].map((m) => m[1]);
}

/** Статус строки описи по коду: последняя ячейка таблицы. */
function opisStatuses(md: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const line of md.split('\n')) {
    const cells = line.split('|').map((c) => c.trim());
    if (/^CL\d+$/.test(cells[1] ?? ''))
      out.set(cells[1], cells[cells.length - 2]);
  }
  return out;
}

/** Дыра реестра без строки в описи или уже закрытая (✅) там. */
function holeProblems(
  rules: [string, LinkRule][],
  statuses: Map<string, string>,
): string[] {
  return rules.flatMap(([name, rule]) => {
    if (!('hole' in rule)) return [];
    const status = statuses.get(rule.hole);
    if (status === undefined) return [`${name}: ${rule.hole} нет в ${OPIS}`];
    return status.startsWith('✅')
      ? [`${name}: ${rule.hole} закрыт (✅) — замени hole на where`]
      : [];
  });
}

describe('реестр связей кабинета', () => {
  it('каждая модель Prisma с полем терапевта есть в реестре, лишних нет', () => {
    const schema = readText('prisma/schema.prisma');
    expect(missingModels(schema, CABINET_MODELS)).toEqual([]);
    for (const name of Object.keys(CABINET_MODELS))
      expect(schema, name).toMatch(new RegExp(`^model ${name} \\{`, 'm'));
  });

  it('контрольный образец: новая модель с therapistId без строки краснит сверку', () => {
    const schema =
      readText('prisma/schema.prisma') +
      '\nmodel SessionRecording {\n  id Int @id\n  therapistId BigInt\n}\n';
    expect(missingModels(schema, CABINET_MODELS)).toEqual(['SessionRecording']);
  });

  it('каждая вкладка карточки и каждый вид справочника есть в реестре', () => {
    const tabs = tabKeys(
      readText('webapp/src/components/therapist/clientTabRoute.ts'),
    );
    expect(tabs).toContain('overview');
    expect(Object.keys(CABINET_TABS).sort()).toEqual([...tabs].sort());
    expect(Object.keys(GUIDE_KIND_LINKS).sort()).toEqual(
      [...GUIDE_ARTICLE_KINDS].sort(),
    );
    expect(
      tabKeys(
        "const SLUG: Record<ClientTab, string> = {\n  overview: '', journal: 'journal',\n};",
      ),
    ).toEqual(['overview', 'journal']);
  });

  it('каждый where — существующий файл, каждая причина «так задумано» — не пустая', () => {
    for (const [name, rule] of cabinetLinkRules()) {
      if ('where' in rule)
        expect(exists(rule.where), `${name}: ${rule.where}`).toBe(true);
      if ('intended' in rule)
        expect(rule.intended.trim().length, name).toBeGreaterThan(10);
    }
  });

  it('каждая дыра стоит в описи открытой; закрытая (✅) дыра в реестре краснит', () => {
    const statuses = opisStatuses(readText(OPIS));
    expect(statuses.size).toBeGreaterThan(0);
    expect(holeProblems(cabinetLinkRules(), statuses)).toEqual([]);
    const closed = new Map([['CL9', '✅ (PR #1)']]);
    expect(
      holeProblems(
        [
          ['UserTask.openSource', { hole: 'CL9' }],
          ['X.y', { hole: 'CL999' }],
        ],
        closed,
      ),
    ).toEqual([
      'UserTask.openSource: CL9 закрыт (✅) — замени hole на where',
      `X.y: CL999 нет в ${OPIS}`,
    ]);
  });
});
