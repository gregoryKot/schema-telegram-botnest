// Сверка (правило №4): типы ответа админки на бэкенде и в shared/ — один
// контракт. Бэкенд shared не импортирует, поэтому сверяются тексты интерфейсов.
import { readFileSync } from 'fs';
import { join } from 'path';
import { interfaceBodies as interfaces } from '../../test-support/interface-bodies';

const read = (...p: string[]) => readFileSync(join(__dirname, ...p), 'utf8');

describe('контракт аналитики админки: бэкенд и shared совпадают', () => {
  const local = read('admin-analytics.types.ts');
  const shared = read(
    '..',
    '..',
    '..',
    'shared',
    'src',
    'analytics',
    'adminAnalytics.ts',
  );

  it('интерфейсы идентичны', () => {
    const a = interfaces(local);
    const b = interfaces(shared);
    expect(a.size).toBeGreaterThan(5);
    expect([...a.keys()].sort()).toEqual([...b.keys()].sort());
    for (const [name, body] of a)
      expect([name, body]).toEqual([name, b.get(name)]);
  });

  it('окна дней одинаковы', () => {
    const days = (s: string) =>
      s.match(/ADMIN_ANALYTICS_DAYS = \[([^\]]*)\]/)?.[1].replace(/\s/g, '');
    expect(days(local)).toBe(days(shared));
    expect(days(local)).toBe('7,30,90');
  });
});
