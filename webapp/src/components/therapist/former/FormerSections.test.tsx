// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FormerSections } from './FormerSections';
import type { FormerData } from './useFormerClientData';

const empty: FormerData = { notes: { notes: [], total: 0 }, concept: null, maps: [], plan: [], path: null };

describe('разделы записей о бывшем клиенте', () => {
  it('пусто везде — одна строка-пояснение, без «—» и заголовков', () => {
    const { container } = render(<FormerSections data={empty} />);
    expect(screen.getByText('Записей по этому клиенту нет')).toBeTruthy();
    expect(container.textContent).not.toContain('—');
    expect(container.querySelector('h3')).toBeNull();
  });

  it('есть только карты — выведен один раздел, пустые не показаны', () => {
    render(<FormerSections data={{ ...empty, maps: [{ id: 1, title: 'Карта проблемы' }] }} />);
    expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual(['Карты режимов']);
  });
});
