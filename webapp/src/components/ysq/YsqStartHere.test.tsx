// @vitest-environment jsdom
// Верх результата теста: оговорка про диагноз всегда; одна точка начала — только когда схем несколько.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { YsqStartHere } from './YsqStartHere';
import { api } from '../../api';

vi.mock('../../api', () => ({ api: { trackEvent: vi.fn() } }));
afterEach(cleanup);

const schema = (name: string) => ({ name, needId: 'attachment', desc: '', tip: '' });
const view = (names: string[], onOpen = vi.fn()) => {
  render(<YsqStartHere schemas={names.map(schema) as never} tr={(ty) => ty} onOpen={onOpen} />);
  return onOpen;
};

describe('YsqStartHere', () => {
  it('несколько схем: предлагает первую из списка и открывает её карточку', () => {
    const onOpen = view(['Покинутость', 'Изоляция']);
    expect(screen.getByText(/Диагноз здесь не ставится/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Открыть эту схему' }));
    expect(onOpen).toHaveBeenCalledWith('Покинутость');
    expect(api.trackEvent).toHaveBeenCalledWith('done_next_step', { from: 'ysq_result', to: 'schema' });
  });

  it.each([[[] as string[]], [['Изоляция']]])('схем %j — без подсказки, оговорка на месте', (names) => {
    view(names);
    expect(screen.getByText(/Диагноз здесь не ставится/)).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
