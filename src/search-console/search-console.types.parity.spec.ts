// Сверка (правило №4): контракт снимка поисковиков на бэкенде и в shared/
// (вкладка «Поисковики» админки) — один. Бэкенд shared не импортирует.
import { readFileSync } from 'fs';
import { join } from 'path';
import { interfaceBodies } from '../test-support/interface-bodies';
import { SEARCH_PROBE_IDS, SOURCE_ENV } from './search-console.types';

const local = readFileSync(join(__dirname, 'search-console.types.ts'), 'utf8');
const shared = readFileSync(
  join(__dirname, '..', '..', 'shared', 'src', 'analytics', 'searchEngines.ts'),
  'utf8',
);

/** Литерал константы без пробелов и висячих запятых. */
const literal = (src: string, name: string) =>
  src
    .match(new RegExp(`export const ${name}[^=]*= ([\\s\\S]*?);\\n`))?.[1]
    .replace(/\s+/g, '')
    .replace(/,([\]}])/g, '$1');

describe('контракт снимка поисковиков: бэкенд и shared совпадают', () => {
  it('интерфейсы идентичны', () => {
    const a = interfaceBodies(local);
    const b = interfaceBodies(shared);
    expect(a.size).toBe(6);
    expect([...a.keys()].sort()).toEqual([...b.keys()].sort());
    for (const [name, body] of a)
      expect([name, body]).toEqual([name, b.get(name)]);
  });

  it.each(['SearchSource'])('тип %s одинаков', (name) => {
    const t = (s: string) =>
      s.match(new RegExp(`export type ${name} = ([^;]+);`))?.[1];
    expect(t(local)).toBe(t(shared));
  });

  it('SOURCE_ENV и SEARCH_PROBE_IDS одинаковы', () => {
    for (const name of ['SOURCE_ENV', 'SEARCH_PROBE_IDS']) {
      expect(literal(local, name)).toBeTruthy();
      expect(literal(local, name)).toBe(literal(shared, name));
    }
    expect(Object.keys(SOURCE_ENV)).toHaveLength(3);
    expect(SEARCH_PROBE_IDS).toHaveLength(4);
  });
});
