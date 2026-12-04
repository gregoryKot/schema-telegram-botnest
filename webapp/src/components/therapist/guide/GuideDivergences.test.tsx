// @vitest-environment jsdom
// Блок «Авторы расходятся»: вопрос, позиции списком «автор — позиция», на листах записей, что на спор ссылаются.
import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import * as guide from '../../../../../shared/src/schemaTherapy/guide';
import { GuideDivergences } from './GuideDivergences';
import { TechniqueSheet } from './TechniqueSheet';

const tr = (_ty: string, vy: string) => vy;
const wrap = (node: React.ReactNode) => render(<MemoryRouter>{node}</MemoryRouter>);

describe('GuideDivergences', () => {
  it('рисует вопрос и позицию каждого автора', () => {
    const d = guide.buildDivergences(tr).find((x) => x.id === 'critic_chair')!;
    wrap(<GuideDivergences ids={['critic_chair']} />);
    const block = screen.getByRole('region', { name: 'Авторы расходятся' });
    expect(within(block).getByText(d.question.replace(/\s*\[[^\]]+\]/g, ''))).toBeTruthy();
    expect(block.querySelectorAll('.gd-points > li')).toHaveLength(d.positions.length);
    for (const p of d.positions) expect(within(block).getByText(p.authors)).toBeTruthy();
  });

  it('без ссылок на спор и с чужим id ничего не рисует', () => {
    const { container } = wrap(<><GuideDivergences /><GuideDivergences ids={['нет такого']} /></>);
    expect(container.querySelector('section')).toBeNull();
  });

  it('лист техники «Работа со стульями» показывает блок на вкладке «Как проводить»', () => {
    const t = guide.techniqueGuide(tr, 'chairwork')!;
    const { container } = wrap(<TechniqueSheet technique={t} onClose={() => {}} />);
    const panel = container.querySelector('[data-tab="steps"]')!;
    expect(panel.querySelector('section[aria-label="Авторы расходятся"]')).not.toBeNull();
  });
});
