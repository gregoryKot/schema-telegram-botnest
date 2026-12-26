// @vitest-environment jsdom
// Блок «Связано» листа справочника: пустые группы не рисуются, без групп нет блока; строка несёт знак листа,
// куда ведёт (знак строки), а тап по строке открывает лист и не подсвечивает раздел.
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { GuideRelated, type RelatedGroup } from './GuideRelated';

const look = (id: string) => (id === 'a' ? { hue: 145, sign: 'strokes' } : null) as ReturnType<NonNullable<RelatedGroup['look']>>;
const group = (over: Partial<RelatedGroup>): RelatedGroup => ({
  kind: 'schema', address: 'schema:x/modeIds', items: [{ id: 'a', name: 'Альфа' }, { id: 'b', name: 'Бета' }], look, ...over,
});

describe('GuideRelated', () => {
  it('пустая группа не рисуется; без непустых групп нет и блока', () => {
    const { container } = render(<GuideRelated groups={[group({ items: [] })]} />);
    expect(container.innerHTML).toBe('');
  });

  it('группы — разделы внутри «Связано»; строка со знаком листа, без знака — без картинки', () => {
    render(<GuideRelated groups={[group({ onOpen: vi.fn() }), group({ kind: 'mode', items: [] })]} />);
    const block = within(screen.getByRole('region', { name: 'Связано' }));
    expect(block.getAllByRole('region').map((r) => r.getAttribute('aria-label'))).toEqual(['Схемы']);
    const [alpha, beta] = block.getAllByRole('button');
    expect(alpha.querySelector('.pp-row-art')).not.toBeNull();
    expect(beta.querySelector('.pp-row-art')).toBeNull();
  });

  it('тап по строке открывает лист и не всплывает к разделу', () => {
    const onOpen = vi.fn();
    const onSection = vi.fn();
    render(<GuideRelated groups={[group({ onOpen })]} />);
    document.body.addEventListener('click', onSection); // корень React — контейнер внутри body
    fireEvent.click(screen.getByRole('button', { name: 'Бета' }));
    expect(onOpen).toHaveBeenCalledWith('b');
    expect(onSection).not.toHaveBeenCalled();
  });

  it('без перехода — названия строкой, без кнопок', () => {
    render(<GuideRelated groups={[group({})]} />);
    expect(screen.getByText('Альфа, Бета')).toBeTruthy();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('группы встают в порядке таблицы под её именами, как бы лист их ни передал', () => {
    const kinds = ['note', 'technique', 'concern', 'schema', 'mode'] as const;
    render(<GuideRelated groups={kinds.map((kind) => group({ kind }))} />);
    const block = within(screen.getByRole('region', { name: 'Связано' }));
    expect(block.getAllByRole('region').map((r) => r.getAttribute('aria-label')))
      .toEqual(['Режимы', 'Схемы', 'Диагнозы и темы', 'Техники', 'Для терапевта']);
  });

  it('в группе видно пять строк, остальное — по «Показать все (N)»', () => {
    const items = Array.from({ length: 7 }, (_, i) => ({ id: `i${i}`, name: `Лист ${i}` }));
    render(<GuideRelated groups={[group({ items, onOpen: vi.fn() })]} />);
    const rows = () => screen.getAllByRole('button', { name: /^Лист/ });
    expect(rows()).toHaveLength(5);
    fireEvent.click(screen.getByRole('button', { name: 'Показать все (7)' }));
    expect(rows()).toHaveLength(7);
    expect(screen.queryByRole('button', { name: /Показать все/ })).toBeNull();
  });

  it('пять и меньше — без «Показать все»; абзац группы стоит над строками', () => {
    render(<GuideRelated groups={[group({ text: 'Про схемы домена', onOpen: vi.fn() })]} />);
    expect(screen.queryByRole('button', { name: /Показать все/ })).toBeNull();
    expect(within(screen.getByRole('region', { name: 'Схемы' })).getByText('Про схемы домена')).toBeTruthy();
  });
});
