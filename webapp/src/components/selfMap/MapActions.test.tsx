// @vitest-environment jsdom
// Низ карты: на открытом шаге 5 главное — свой план; Критик и детская часть ведут в поддержку.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { MapActions } from './MapActions';

vi.mock('../path/NeedPersonLink', () => ({ NeedPersonLink: () => null }));
afterEach(cleanup);

const fns = () => ({ onReply: vi.fn(), onSupport: vi.fn(), onNewCase: vi.fn(), onPlan: vi.fn() });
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

  it.each(['punitive', 'child'])('%s на шаге 5 — план главным, «Поддержать себя» ссылкой', (kind) => {
    const f = fns();
    render(<MapActions focus={focus(kind)} {...f} />);
    expect(buttons()).toEqual(['Собрать свой план', 'Поддержать себя', 'Разобрать новый момент']);
    fireEvent.click(screen.getByRole('button', { name: 'Поддержать себя' }));
    expect(f.onSupport).toHaveBeenCalled();
  });

  it('вышла детская часть — поддержка главной, не новый разбор', () => {
    const { onPlan: _onPlan, ...f } = fns();
    render(<MapActions focus={focus('child')} {...f} />);
    expect(buttons()).toEqual(['Поддержать себя', 'Разобрать новый момент']);
  });

  it('план сохранён — карта говорит, что шаги пройдены и где план', () => {
    const { onPlan: _onPlan, ...f } = fns();
    render(<MapActions focus={focus('child')} {...f} done />);
    expect(screen.getByText('Шаги пройдены. Мой план — на «Сегодня».')).toBeTruthy();
    expect(screen.queryByText('Открыт шаг 5')).toBeNull();
  });

  it('шаг не открыт — о плане не зовёт', () => {
    const { onPlan: _onPlan, ...f } = fns();
    render(<MapActions focus={focus('part')} {...f} />);
    expect(screen.queryByText('Открыт шаг 5')).toBeNull();
    expect(buttons()).toEqual(['Ответить этой части', 'Разобрать новый момент']);
  });
});
