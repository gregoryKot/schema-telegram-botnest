import { describe, it, expect } from 'vitest';
import { pathTemplate } from '../../../../../../shared/src/therapy/path/templates';
import { pathStart } from './pathStart';

const tpl = pathTemplate((t) => t, 'general')!.phases[0];

describe('pathStart', () => {
  it('старт сегодня: фаза идёт, первые дела — история и опросник', () => {
    const start = pathStart('2026-12-26', '2026-12-26', 0, tpl, [], () => null);
    expect(start.startPhase).toBe(0);
    expect(start.items?.map((i) => i.text)).toEqual(['История жизни и запрос', 'Опросник схем']);
  });

  it('старт в будущем: ничего не начинается', () => {
    expect(pathStart('2027-01-10', '2026-12-26', 0, tpl, [], () => null)).toEqual({});
  });
});
