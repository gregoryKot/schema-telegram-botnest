// @vitest-environment jsdom
// Много фаз: подписи не помещаются — лента без них (строку «название · фаза N из M» показывает CSS).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import type { PhaseRow } from '../path/pathView';
import { PhaseStrip } from './PhaseStrip';

const rows = (n: number) => Array.from({ length: n }, (_, i) => (
  { phase: { id: i + 1, name: `Фаза ${i + 1}` }, index: i, done: false, current: i === 0, tpl: null }
)) as unknown as PhaseRow[];

const strip = (count: number, width: number) => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(width);
  const { container } = render(<PhaseStrip rows={rows(count)} shownId={1} onPick={() => {}} menu={null} />);
  return container.querySelector('.ps-strip')!.classList.contains('is-crowded');
};

afterEach(() => vi.restoreAllMocks());

describe('PhaseStrip', () => {
  it('20 фаз на широкой колонке — подписям тесно', () => expect(strip(20, 1000)).toBe(true));
  it('5 фаз на той же ширине — подписи остаются', () => expect(strip(5, 1000)).toBe(false));
  it('ширина ещё не измерена — подписи не прячутся', () => expect(strip(20, 0)).toBe(false));
});
