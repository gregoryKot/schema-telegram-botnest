// @vitest-environment jsdom
// ModeMapContextMenu — контекстное меню правого клика на карте режимов
// (0% покрытия). Проверяем: пункты рендерятся, клик по пункту выполняет
// действие И закрывает меню, клик по фону и правый клик по фону тоже закрывают.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ModeMapContextMenu } from './ModeMapContextMenu';

afterEach(() => {
  cleanup();
});

describe('ModeMapContextMenu', () => {
  it('рендерит все пункты меню', () => {
    render(<ModeMapContextMenu x={10} y={20} items={[
      { label: 'Переименовать', onClick: vi.fn() },
      { label: 'Удалить', onClick: vi.fn(), danger: true },
    ]} onClose={vi.fn()} />);
    expect(screen.getByText('Переименовать')).toBeTruthy();
    expect(screen.getByText('Удалить')).toBeTruthy();
  });

  it('клик по пункту вызывает его onClick и закрывает меню', () => {
    const onClick = vi.fn();
    const onClose = vi.fn();
    render(<ModeMapContextMenu x={0} y={0} items={[{ label: 'Удалить', onClick }]} onClose={onClose} />);
    fireEvent.click(screen.getByText('Удалить'));
    expect(onClick).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('клик по фону закрывает меню, не вызывая пункты', () => {
    const onClick = vi.fn();
    const onClose = vi.fn();
    render(<ModeMapContextMenu x={0} y={0} items={[{ label: 'Удалить', onClick }]} onClose={onClose} />);
    fireEvent.click(document.querySelector('.mm2-ctx-back') as HTMLElement);
    expect(onClose).toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('Escape закрывает меню и не доходит до остальных слушателей (выбор узла остаётся)', () => {
    const onClose = vi.fn();
    const other = vi.fn();
    window.addEventListener('keydown', other);
    render(<ModeMapContextMenu x={0} y={0} items={[]} onClose={onClose} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    window.removeEventListener('keydown', other);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(other).not.toHaveBeenCalled();
  });

  it('повторный правый клик по фону тоже закрывает меню (не открывает браузерное контекстное)', () => {
    const onClose = vi.fn();
    render(<ModeMapContextMenu x={0} y={0} items={[]} onClose={onClose} />);
    fireEvent.contextMenu(document.querySelector('.mm2-ctx-back') as HTMLElement);
    expect(onClose).toHaveBeenCalled();
  });
});

describe('ModeMapContextMenu: фокус', () => {
  const items = [{ label: 'Один', onClick: vi.fn() }, { label: 'Два', onClick: vi.fn() }];

  it('фокус встаёт на первый пункт, Tab и Shift+Tab ходят по кругу по пунктам', () => {
    render(<ModeMapContextMenu x={0} y={0} items={items} onClose={vi.fn()} />);
    const [a, b] = screen.getAllByRole('menuitem');
    expect(document.activeElement).toBe(a);
    fireEvent.keyDown(a, { key: 'Tab' });
    expect(document.activeElement).toBe(b);
    fireEvent.keyDown(b, { key: 'Tab' });
    expect(document.activeElement).toBe(a);
    fireEvent.keyDown(a, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(b);
    fireEvent.keyDown(b, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(a);
    fireEvent.keyDown(a, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(b);
  });

  it('после закрытия фокус возвращается туда, откуда меню открыли', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    const { unmount } = render(<ModeMapContextMenu x={0} y={0} items={items} onClose={vi.fn()} />);
    expect(document.activeElement).not.toBe(opener);
    unmount();
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  it('меню лежит внутри слоя фона; клик по самому меню не закрывает', () => {
    const onClose = vi.fn();
    render(<ModeMapContextMenu x={0} y={0} items={[{ label: 'Пункт', onClick: vi.fn() }]} onClose={onClose} />);
    const layer = document.querySelector('.mm2-ctx-back') as HTMLElement;
    expect(layer.contains(screen.getByRole('menu'))).toBe(true);
    fireEvent.click(screen.getByRole('menu'));
    expect(onClose).not.toHaveBeenCalled();
  });
});
