// @vitest-environment jsdom
// Низ «Коротко»: фраза «с чего начать» только у пустой сводки, кнопки — для ещё не выбранного.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ConceptDigestStart } from './ConceptDigestStart';
import { missingPicks } from './conceptPicks';

afterEach(() => cleanup());

describe('missingPicks', () => {
  it('возвращает виды, где ничего не выбрано, в порядке схемы, режимы, запрос', () => {
    expect(missingPicks({ activeSchemaIds: [], activeModeIds: ['a'], activeConcernIds: [] })).toEqual(['schemas', 'concerns']);
    expect(missingPicks({ activeSchemaIds: ['a'], activeModeIds: ['a'], activeConcernIds: ['a'] })).toEqual([]);
  });
});

describe('ConceptDigestStart', () => {
  it('фраза «Здесь соберётся суть случая» — только у пустой сводки', () => {
    const { rerender } = render(<ConceptDigestStart missing={['schemas']} empty onAdd={vi.fn()} />);
    expect(screen.getByText(/Здесь соберётся суть случая/)).toBeTruthy();
    rerender(<ConceptDigestStart missing={['schemas']} empty={false} onAdd={vi.fn()} />);
    expect(screen.queryByText(/Здесь соберётся суть случая/)).toBeNull();
  });

  it('кнопки только для недостающих видов; клик зовёт onAdd с видом', () => {
    const onAdd = vi.fn();
    render(<ConceptDigestStart missing={['modes', 'concerns']} empty={false} onAdd={onAdd} />);
    expect(screen.queryByRole('button', { name: '+ Схемы' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '+ Режимы' }));
    expect(onAdd).toHaveBeenCalledWith('modes');
  });

  it('всё выбрано и сводка не пустая — ничего не рисует', () => {
    const { container } = render(<ConceptDigestStart missing={[]} empty={false} onAdd={vi.fn()} />);
    expect(container.firstChild).toBeNull();
  });
});
