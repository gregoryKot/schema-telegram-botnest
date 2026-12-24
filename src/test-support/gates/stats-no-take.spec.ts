// /stats считает агрегаты, не обрезанную выборку: красный на `distinct` вместе с `take` и на `take` без
// `orderBy` во всех файлах отчёта и обзоре клиентов терапевта. Последние N с orderBy законны.
import { readFileSync } from 'fs';
import { join, relative, sep } from 'path';
import * as ts from 'typescript';
import { collectSourceFiles } from '../../security/collect-source-files';

const SRC = join(__dirname, '..', '..');
const REPORT_FILE =
  /^(stats|bot)\/[^/]*(metrics|stats|client-overview)[^/]*\.ts$/;

function reportFiles(): string[] {
  return ['stats', 'bot']
    .flatMap((dir) => collectSourceFiles(join(SRC, dir)))
    .map((f) => relative(SRC, f).split(sep).join('/'))
    .filter((f) => REPORT_FILE.test(f));
}

function propNames(obj: ts.ObjectLiteralExpression): Set<string> {
  const names = new Set<string>();
  for (const p of obj.properties) {
    if (p.name && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name))) {
      names.add(p.name.text);
    }
  }
  return names;
}

/** Нарушения в тексте файла: строки вида `строка: причина`. */
function violations(code: string): string[] {
  const sf = ts.createSourceFile('x.ts', code, ts.ScriptTarget.Latest, true);
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node)) {
      const arg = node.arguments[0];
      if (arg && ts.isObjectLiteralExpression(arg)) {
        const names = propNames(arg);
        const line =
          sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
        if (names.has('take') && names.has('distinct')) {
          found.push(`${line}: distinct + take`);
        } else if (names.has('take') && !names.has('orderBy')) {
          found.push(`${line}: take без orderBy`);
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return found;
}

describe('отчёт /stats не считает по обрезанной выборке', () => {
  it('в файлах отчёта нет distinct+take и take без orderBy', () => {
    const found = reportFiles().flatMap((f) =>
      violations(readFileSync(join(SRC, f), 'utf8')).map((v) => `${f}:${v}`),
    );
    expect(found).toEqual([]);
  });

  it('сканер видит файлы отчёта (иначе проверка ничего не доказывает)', () => {
    const files = reportFiles();
    expect(files).toEqual(
      expect.arrayContaining([
        'stats/bot.admin-stats.service.ts',
        'stats/bot.product-metrics.service.ts',
        'stats/stats-report.service.ts',
        'bot/bot.client-overview.service.ts',
      ]),
    );
    expect(files.some((f) => f.endsWith('.spec.ts'))).toBe(false);
  });

  describe('контрольные образцы', () => {
    it('прежний подсчёт «ядра» (distinct + take) краснеет', () => {
      const old = `class S { f(d30: string) { return this.prisma.rating.findMany({
        where: { date: { gte: d30 } },
        select: { date: true, userId: true },
        distinct: ['userId', 'date'],
        take: 5000,
      }); } }`;
      expect(violations(old)).toEqual(['1: distinct + take']);
    });

    it('distinct + take краснеет и с orderBy: счёт по урезанному множеству неверен', () => {
      const code = `f({ distinct: ['userId'], orderBy: { date: 'desc' }, take: 5000 })`;
      expect(violations(code)).toEqual(['1: distinct + take']);
    });

    it('take без orderBy краснеет', () => {
      expect(violations(`p.user.findMany({ take: 10 })`)).toEqual([
        '1: take без orderBy',
      ]);
    });

    it('«последние N» с orderBy и без distinct — законно', () => {
      const code = `p.analyticsEvent.findMany({ orderBy: { createdAt: 'desc' }, take: 5 })`;
      expect(violations(code)).toEqual([]);
    });

    it('distinct без take (полная выборка) и агрегат groupBy — законно', () => {
      const code = `p.rating.findMany({ distinct: ['needId'] }); p.rating.groupBy({ by: ['needId'], _avg: { value: true } })`;
      expect(violations(code)).toEqual([]);
    });
  });
});
