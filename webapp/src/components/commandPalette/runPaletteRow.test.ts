// @vitest-environment jsdom
// Строка поиска, открывающая текст, передаёт запрос на открытый лист (FindInPage); остальные — нет.
import { describe, expect, it, vi } from 'vitest';
import { onFindRequest } from '../findInPage/findRequest';
import { runPaletteRow } from './runPaletteRow';
import type { CmdRow } from './cmdRow';

const row = (kind: CmdRow['kind']): CmdRow => ({ key: `${kind}:1`, kind, group: 'g', label: 'Критик', mark: { sign: 'sheets' }, search: 'Критик', action: vi.fn(), transient: true });

describe('runPaletteRow и поиск на листе', () => {
  it('лист справочника по запросу — запрос уходит; раздел или пустой запрос — нет', () => {
    const got: string[] = [];
    const stop = onFindRequest((r) => got.push(r.query));
    const close = (then: () => void) => then();
    runPaletteRow(row('guide'), ' критик ', close);
    runPaletteRow(row('section'), 'критик', close);
    runPaletteRow(row('article'), '', close);
    stop();
    expect(got).toEqual(['критик']);
  });
});
