// @vitest-environment jsdom
// ToolbarControls (TbBtn/TbSep) — примитивы тулбара карты режимов. Проверяем:
// тултип появляется по hover и не у disabled кнопки, disabled блокирует клик.
// Выпадающее меню — общий components/Dropdown, его тесты рядом с ним.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { TbBtn, TbSep } from './ToolbarControls';
import { TIP_DELAY_MS, TIP_WARM_MS } from './useTbTip';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

describe('TbBtn', () => {
  it('клик по активной кнопке зовёт onClick', () => {
    const onClick = vi.fn();
    render(<TbBtn label="Отменить" onClick={onClick}>↩</TbBtn>);
    fireEvent.click(screen.getByText('↩'));
    expect(onClick).toHaveBeenCalled();
  });

  it('первая подсказка ждёт задержку, соседняя после неё — сразу', () => {
    vi.useFakeTimers();
    render(<><TbBtn label="Отменить" onClick={vi.fn()}>↩</TbBtn><TbBtn label="Вернуть" onClick={vi.fn()}>↪</TbBtn></>);
    wait(TIP_WARM_MS); // остыть после прошлых тестов
    fireEvent.mouseEnter(screen.getByText('↩'));
    wait(TIP_DELAY_MS - 1);
    expect(screen.queryByText('Отменить')).toBeNull();
    wait(1);
    expect(screen.getByText('Отменить')).toBeTruthy();
    fireEvent.mouseLeave(screen.getByText('↩'));
    expect(screen.queryByText('Отменить')).toBeNull();
    fireEvent.mouseEnter(screen.getByText('↪'));
    expect(screen.getByText('Вернуть')).toBeTruthy();
    fireEvent.mouseLeave(screen.getByText('↪'));
    wait(TIP_WARM_MS);
    fireEvent.mouseEnter(screen.getByText('↩'));
    expect(screen.queryByText('Отменить')).toBeNull();
  });

  it('фокус с клавиатуры показывает сразу, Escape убирает; фокус от мыши не показывает', () => {
    render(<TbBtn label="Отменить" onClick={vi.fn()}>↩</TbBtn>);
    const btn = screen.getByRole('button', { name: 'Отменить' });
    fireEvent.pointerDown(document);
    fireEvent.focus(btn);
    expect(screen.queryByText('Отменить')).toBeNull();
    fireEvent.blur(btn);
    fireEvent.keyDown(document, { key: 'Tab' });
    fireEvent.focus(btn);
    expect(screen.getByText('Отменить')).toBeTruthy();
    fireEvent.keyDown(btn, { key: 'Escape' });
    expect(screen.queryByText('Отменить')).toBeNull();
  });

  it('кнопку отключили под мышью — подсказка не всплывает после включения', () => {
    vi.useFakeTimers();
    const btn = (disabled: boolean) => <TbBtn label="Отменить" onClick={vi.fn()} disabled={disabled}>↩</TbBtn>;
    const { rerender } = render(btn(false));
    fireEvent.mouseEnter(screen.getByText('↩'));
    wait(TIP_DELAY_MS);
    rerender(btn(true));
    rerender(btn(false));
    expect(screen.queryByText('Отменить')).toBeNull();
  });

  it('без наведения (касание) подсказки нет', () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    render(<TbBtn label="Отменить" onClick={vi.fn()}>↩</TbBtn>);
    fireEvent.mouseEnter(screen.getByText('↩'));
    wait(TIP_DELAY_MS);
    expect(screen.queryByText('Отменить')).toBeNull();
  });

  it('disabled-кнопка не показывает тултип по hover и не кликается', () => {
    const onClick = vi.fn();
    render(<TbBtn label="Отменить" onClick={onClick} disabled>↩</TbBtn>);
    fireEvent.mouseEnter(screen.getByText('↩'));
    expect(screen.queryByText('Отменить')).toBeNull();
    fireEvent.click(screen.getByText('↩'));
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('TbSep', () => {
  it('рендерится без падений', () => {
    expect(() => render(<TbSep />)).not.toThrow();
  });
});
