// @vitest-environment node
// «План» берёт шрифт только из ролей (shared/src/theme/type.css): новый кегль на вкладке — это новая роль.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseRules } from './cssRules.test-helpers';

const read = (f: string) => parseRules(readFileSync(join(__dirname, f), 'utf8'));
const plan = read('therapist-plan-session.css');
const type = readFileSync(join(__dirname, '../../../shared/src/theme/type.css'), 'utf8');

const foreign = (rules: typeof plan) => rules.flatMap((r) => r.body.split(';')
  .map((d) => d.trim())
  .filter((d) => /^font(-[a-z-]+)?\s*:/.test(d) && !/^font:\s*(var\(--type-[a-z]+\)|inherit)$/.test(d))
  .map((d) => `${r.selectors.join(', ')} { ${d} }`));
const roleOf = (sel: string) => plan.filter((r) => !r.media && r.selectors.includes(sel))
  .map((r) => /font:\s*var\(--type-([a-z]+)\)/.exec(r.body)?.[1]).filter(Boolean).join();

describe('роли текста на вкладке «План»', () => {
  it('в стилях вкладки нет своих кеглей, семей и весов', () => {
    expect(foreign(plan)).toEqual([]);
  });

  it('контрольный образец: свой кегль ловится', () => {
    expect(foreign(parseRules('.x { font-size: 2rem; } .y { font: 400 1rem var(--serif); }'))).toHaveLength(2);
  });

  it('строки списков — одна роль, заголовки — роль раздела', () => {
    expect(roleOf('.ps-row')).toBe('row');
    expect(roleOf('.ps-foot .tcp-row b')).toBe('row');
    for (const sel of ['.ps-h', '.ps-title', '.tcp-blank-col.pl-stack .tk-empty h2']) expect(roleOf(sel), sel).toBe('section');
    expect(roleOf('.ps-goalline')).toBe('text');
  });

  it('Geologica — у названий страницы и раздела; из исключений Книги — крупные числа и приветствие', () => {
    const serif = [...type.matchAll(/--type-([a-z-]+):[^;]*--font-serif/g)].map((m) => m[1]);
    expect([...new Set(serif)].sort()).toEqual(['greeting', 'num', 'num-big', 'page', 'section']);
  });
});
