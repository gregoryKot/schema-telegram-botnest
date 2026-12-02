import { describe, it, expect } from 'vitest';
import type { DigestRow } from './conceptDigestModel';
import { condenseSchemasRow } from './condenseSchemas';

describe('condenseSchemasRow', () => {
  const mk = (n: number): DigestRow => {
    const items = Array.from({ length: n }, (_, i) => ({ text: `С${i}` }));
    return { key: 'schemas', label: 'Схемы', kind: 'chips', items, text: '' };
  };
  it('до двух схем — как есть', () => {
    const rows = [mk(2)];
    expect(condenseSchemasRow(rows)).toEqual(rows);
  });
  it('больше двух — две и «ещё N», текст склеен; чужие строки не трогает', () => {
    const goal: DigestRow = {
      key: 'goal',
      label: 'Цель',
      kind: 'text',
      items: [{ text: 'ц' }],
      text: 'ц',
    };
    const [r, g] = condenseSchemasRow([mk(10), goal]);
    expect(r.items.map((i) => i.text)).toEqual(['С0', 'С1', 'ещё\u00a08']);
    expect(r.text).toBe('С0 · С1 · ещё\u00a08');
    expect(g).toBe(goal);
  });
});
