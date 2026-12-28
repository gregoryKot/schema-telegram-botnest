// @vitest-environment jsdom
// Верх результата теста: оговорка про диагноз всегда; одна точка начала — только когда схем несколько.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { YsqStartHere } from './YsqStartHere';
import { YSQTestSheet } from '../YSQTestSheet';
import { QUESTIONS, YSQ_RESULT_KEY } from '../../hooks/useYsqTest';
import { api } from '../../api';

vi.mock('../../api', () => ({
  api: {
    getYsqHistory: vi.fn().mockResolvedValue([]),
    getYsqResult: vi.fn().mockResolvedValue(null),
    getYsqProgress: vi.fn().mockResolvedValue(null),
    saveYsqResult: vi.fn().mockResolvedValue(undefined),
    trackEvent: vi.fn(),
    trackPublicEvent: vi.fn(),
  },
}));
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

describe('YsqStartHere в тесте', () => {
  it.each([[undefined, 0], [vi.fn(), 1]])('карточку показать негде (%#) — кнопки нет', async (onViewSchemas, buttons) => {
    localStorage.setItem(YSQ_RESULT_KEY, JSON.stringify({ date: new Date().toISOString(), answers: Array(QUESTIONS.length).fill(6) }));
    render(<MemoryRouter><YSQTestSheet onClose={vi.fn()} onViewSchemas={onViewSchemas} /></MemoryRouter>);
    expect(await screen.findByText(/Диагноз здесь не ставится/)).toBeTruthy();
    expect(screen.queryAllByRole('button', { name: 'Открыть эту схему' })).toHaveLength(buttons);
    localStorage.clear();
  });
});
