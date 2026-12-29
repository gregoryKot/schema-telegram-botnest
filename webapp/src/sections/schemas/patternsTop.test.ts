// @vitest-environment node
// Вход в тест на бумаге глины над первой группой близкой бумаги — белая плитка; пара «Выраженные + Тест».
import { describe, it, expect } from 'vitest';
import { firstGroupHue, patternsTop } from './patternsTop';
import type { ScreenBlockId } from '../../../../shared/src/screens/screenBlocks';

const blocks = (hidden: ScreenBlockId[] = []) => ({ isHidden: (id: ScreenBlockId) => hidden.includes(id) });
const d = { loading: false, ysqSchemaIds: [] as string[], ysqScores: {} };
const base = { ysqEntry: 'white' as const, blocks: blocks(), d, schemaIds: ['abandonment'] };

describe('firstGroupHue — лист под входом в тест', () => {
  it('первая группа по порядку данных, а не по порядку выбора; групп нет — null', () => {
    expect(firstGroupHue(['abandonment'])).toBe(40);
    expect(firstGroupHue([])).toBeNull();
  });
});

describe('patternsTop — верхняя пара', () => {
  it('пара «Выраженные + Тест»: выраженные — по ранжированным схемам, а не по сырым id', () => {
    expect(patternsTop({ ...base, d: { ...d, ysqSchemaIds: ['нет-такой'] } }).pair).toEqual({ expressed: false, tile: true });
    expect(patternsTop({ ...base, blocks: blocks(['ysq_status']) }).pair).toEqual({ expressed: false, tile: false });
  });
});

describe('patternsTop — вид плитки теста по листу ниже', () => {
  const desk = { ...base, ysqEntry: 'paper' as const };

  it('бумага теста над первой группой глины («Нарушение связи», 40) — белый лист; далёкая группа или групп нет — бумага', () => {
    expect(patternsTop({ ...desk, schemaIds: ['abandonment'] }).ysqEntry).toBe('white');
    expect(patternsTop({ ...desk, schemaIds: ['self_sacrifice'] }).ysqEntry).toBe('paper');
    expect(patternsTop({ ...desk, schemaIds: [] }).ysqEntry).toBe('paper');
  });

  it('белый от героя и скрытый вход не меняются группой ниже', () => {
    expect(patternsTop({ ...desk, ysqEntry: 'white', schemaIds: ['self_sacrifice'] }).ysqEntry).toBe('white');
    expect(patternsTop({ ...desk, ysqEntry: 'hidden', schemaIds: ['abandonment'] }).ysqEntry).toBe('hidden');
  });
});
