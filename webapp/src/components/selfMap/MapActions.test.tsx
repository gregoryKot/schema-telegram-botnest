// @vitest-environment jsdom
// Низ карты на открытом шаге 5: главное — свой план, но после Критика сперва поддержка.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { MapActions } from './MapActions';

vi.mock('../path/NeedPersonLink', () => ({ NeedPersonLink: () => null }));
afterEach(cleanup);

const fns = () => ({ onReply: vi.fn(), onOpenCritic: vi.fn(), onNewCase: vi.fn(), onPlan: vi.fn() });
const focus = (kind: string) =>
  ({ forward: { modeId: 'detached_protector', name: 'Защитник', count: 3, kind } }) as never;
const buttons = () => screen.getAllByRole('button').map((b) => b.textContent);

describe('MapActions', () => {
  it('открыт шаг 5 — «Собрать свой план» главным, разбор ссылкой', () => {
    const f = fns();
    render(<MapActions focus={focus('part')} {...f} />);
    expect(screen.getByText('Открыт шаг 5')).toBeTruthy();
    expect(buttons()).toEqual(['Собрать свой план', 'Разобрать новый момент']);
    fireEvent.click(screen.getByRole('button', { name: 'Собрать свой план' }));
    expect(f.onPlan).toHaveBeenCalled();
  });

  it('вышел Карающий Критик — поддержка остаётся главной, план ссылкой', () => {
    render(<MapActions focus={focus('punitive')} {...fns()} />);
    expect(buttons()).toEqual(['Поддержать себя', 'Собрать свой план', 'Разобрать новый момент']);
  });

  it('шаг не открыт — о плане не зовёт', () => {
    const { onPlan: _onPlan, ...f } = fns();
    render(<MapActions focus={focus('part')} {...f} />);
    expect(screen.queryByText('Открыт шаг 5')).toBeNull();
    expect(buttons()).toEqual(['Ответить этой части', 'Разобрать новый момент']);
  });
});
