// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PhaseUnphased } from './PhaseUnphased';
import { PLAN_ITEM_DRAG_TYPE } from './phaseDrop';

const dt = { types: [PLAN_ITEM_DRAG_TYPE], getData: () => '7', setData: () => {}, dropEffect: '', effectAllowed: '' };

function Board({ onDropItem }: { onDropItem: (id: number) => void }) {
  return (
    <>
      <div data-testid="row" draggable />
      <PhaseUnphased items={[]} phases={[]} renderRow={() => null} onDropItem={onDropItem} />
    </>
  );
}

describe('PhaseUnphased: пустой раздел как приёмник', () => {
  it('без перетаскивания не рисуется; во время — есть, бросок выносит пункт из фазы', () => {
    const fn = vi.fn();
    render(<Board onDropItem={fn} />);
    expect(screen.queryByRole('region', { name: 'Без фазы' })).toBeNull();

    fireEvent.dragStart(screen.getByTestId('row'), { dataTransfer: dt });
    const zone = screen.getByRole('region', { name: 'Без фазы' });
    fireEvent.drop(zone, { dataTransfer: dt });
    expect(fn).toHaveBeenCalledWith(7);
    expect(screen.queryByRole('region', { name: 'Без фазы' })).toBeNull();
  });

  it('чужое перетаскивание приёмник не показывает', () => {
    render(<Board onDropItem={vi.fn()} />);
    fireEvent.dragStart(screen.getByTestId('row'), { dataTransfer: { types: ['text/plain'] } });
    expect(screen.queryByRole('region', { name: 'Без фазы' })).toBeNull();
  });
});
