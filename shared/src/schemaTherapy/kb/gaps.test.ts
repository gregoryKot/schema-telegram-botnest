// Дыры базы знаний только убывают (.claude/rules/knowledge-base.md, раздел 4): число строк каждого
// списка kb/gaps.ts не выше потолка, а строка todo названа по id в docs/BACKLOG.md.
import { describe, expect, it } from 'vitest';
import { gapsGrowth } from './check';
import * as gaps from './gaps';
import type { KbGap } from './gaps';
import { readText } from './kbFs.test-helpers';

/** Потолок строк по спискам. Закрыл дыру — опусти число; поднимать нельзя. */
const CEILING: Record<string, number> = {
  MODES_WITHOUT_SCHEMA: 4,
  PROPOSED_MODES_WITHOUT_LINKS: 36,
  TECHNIQUES_WITHOUT_SECTION: 10,
  TEXT_MENTIONS_WITHOUT_LINK: 24,
};

const lists = Object.entries(gaps).filter(
  (e): e is [string, Record<string, KbGap>] =>
    typeof e[1] === 'object' && e[1] !== null,
);

describe('kb/gaps.ts не растёт', () => {
  it('gapsGrowth: рост и снижение против потолка', () => {
    expect(gapsGrowth({ A: 2 }, { A: 3, B: 1 })).toEqual({
      grown: ['A', 'B'],
      shrunk: [],
    });
    expect(gapsGrowth({ A: 2 }, { A: 1 })).toEqual({
      grown: [],
      shrunk: ['A'],
    });
  });

  it('число строк каждого списка — не выше потолка, и потолок опущен до факта', () => {
    const current = Object.fromEntries(
      lists.map(([k, v]) => [k, Object.keys(v).length]),
    );
    const r = gapsGrowth(CEILING, current);
    expect(
      r.grown,
      'новая дыра: закрой её связью в поле, а не строкой в kb/gaps.ts',
    ).toEqual([]);
    expect(
      r.shrunk,
      'дыр стало меньше — опусти CEILING в kb/gaps.test.ts',
    ).toEqual([]);
  });

  it('каждая строка todo названа по id в docs/BACKLOG.md', () => {
    const backlog = readText('docs/BACKLOG.md');
    const todo = lists.flatMap(([, v]) =>
      Object.entries(v)
        .filter(([, g]) => g.kind === 'todo')
        .map(([id]) => id),
    );
    expect(todo.filter((id) => !backlog.includes(`\`${id}\``))).toEqual([]);
  });
});
