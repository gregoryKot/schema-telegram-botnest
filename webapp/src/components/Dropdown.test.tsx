// @vitest-environment jsdom
// Dropdown — выпадающее меню у кнопки (тулбар карты режимов, меню «⋯ Ещё»
// концептуализации). Проверяем: закрывается по фону и Escape (фокус возвращается
// кнопке-якорю), не падает без якоря, фокус уходит на первый пункт, в role="menu"
// стрелки ходят по кругу, минуя disabled; анимация — только без клавиатуры.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { createRef } from 'react';
import { Dropdown } from './Dropdown';

afterEach(() => {
  cleanup();
});

function renderMenu(onClose = vi.fn()) {
  const ref = createRef<HTMLDivElement>();
  render(
    <div>
      <div ref={ref}><button type="button">Якорь</button></div>
      <Dropdown onClose={onClose} anchorRef={ref} role="menu" label="Ещё действия">
        <button type="button" role="menuitem">Первый</button>
        <button type="button" role="menuitem" disabled>Занят</button>
        <button type="button" role="menuitem">Третий</button>
      </Dropdown>
    </div>,
  );
  return onClose;
}

describe('Dropdown', () => {
  it('клик по фону зовёт onClose', () => {
    const onClose = vi.fn();
    const ref = createRef<HTMLDivElement>();
    render(
      <div>
        <div ref={ref} />
        <Dropdown onClose={onClose} anchorRef={ref}><span>Пункт</span></Dropdown>
      </div>,
    );
    fireEvent.click(screen.getByLabelText('Закрыть'));
    expect(onClose).toHaveBeenCalled();
  });

  it('вид общий: панель — .ds-menu, подложка — .ds-backdrop', () => {
    renderMenu();
    expect(screen.getByRole('menu').classList.contains('ds-menu')).toBe(true);
    expect(screen.getByLabelText('Закрыть').classList.contains('ds-backdrop')).toBe(true);
  });

  it('без anchorRef.current не падает (не позиционируется, но не крашится)', () => {
    const ref = createRef<HTMLDivElement>();
    expect(() =>
      render(<Dropdown onClose={vi.fn()} anchorRef={ref}><span>Пункт</span></Dropdown>),
    ).not.toThrow();
  });

  it('рендерит переданный контент, когда anchor существует', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <div>
        <div ref={ref} />
        <Dropdown onClose={vi.fn()} anchorRef={ref}><span>Пункт меню</span></Dropdown>
      </div>,
    );
    expect(screen.getByText('Пункт меню')).toBeTruthy();
  });

  it('Escape зовёт onClose и возвращает фокус кнопке-якорю', () => {
    const onClose = renderMenu();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Якорь' }));
  });

  it('role="menu": контейнер подписан, фокус на первом пункте', () => {
    renderMenu();
    expect(screen.getByRole('menu', { name: 'Ещё действия' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Первый' }));
  });

  it('стрелки ходят по пунктам по кругу, пропуская disabled', () => {
    renderMenu();
    const menu = screen.getByRole('menu');
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Третий' }));
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Первый' }));
    fireEvent.keyDown(menu, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Третий' }));
  });
});

// Меню тулбара холста лежало ПОД плашкой статуса (ревью b34): якорь внутри .react-flow,
// у которого свой контекст наложения. С portal меню и подложка — прямые дети body.
describe('Dropdown: portal', () => {
  const renderIn = (portal: boolean) => {
    const ref = createRef<HTMLDivElement>();
    return render(
      <div data-testid="ctx"><div ref={ref}><button type="button">Якорь</button></div>
        <Dropdown onClose={vi.fn()} anchorRef={ref} portal={portal}><button type="button">Пункт</button></Dropdown>
      </div>,
    );
  };
  it('portal: меню и подложка — дети body, вне контекста якоря', () => {
    renderIn(true);
    const menu = screen.getByText('Пункт').closest('.ds-menu')!;
    expect(menu.parentElement).toBe(document.body);
    expect(document.querySelector('.ds-backdrop')!.parentElement).toBe(document.body);
    expect(screen.getByTestId('ctx').contains(menu)).toBe(false);
  });
  it('без portal — рядом с якорем, как раньше', () => {
    renderIn(false);
    expect(screen.getByTestId('ctx').contains(screen.getByText('Пункт'))).toBe(true);
  });
});

describe('Dropdown: вход', () => {
  it('открыто мышью — растёт от якоря, с клавиатуры — без анимации', () => {
    fireEvent.pointerDown(document);
    renderMenu();
    expect(screen.getByRole('menu').classList.contains('ds-menu--in')).toBe(true);
    expect(screen.getByRole('menu').style.transformOrigin).toBe('0px 0px');
    cleanup();
    fireEvent.keyDown(document, { key: 'Enter' });
    renderMenu();
    expect(screen.getByRole('menu').classList.contains('ds-menu--in')).toBe(false);
  });

  it('меню без role тоже ставит фокус на первый пункт', () => {
    const ref = createRef<HTMLDivElement>();
    render(<div><div ref={ref} /><Dropdown onClose={vi.fn()} anchorRef={ref}><button type="button">PNG</button></Dropdown></div>);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'PNG' }));
  });
});

describe('Dropdown: край колонки', () => {
  it('в .tk-col меню кончается на краю её содержимого', () => {
    const ref = createRef<HTMLDivElement>();
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return (this.className === 'tk-col' ? new DOMRect(0, 0, 940, 600) : this === ref.current ? new DOMRect(860, 100, 40, 40) : new DOMRect(0, 0, 220, 100)) as DOMRect;
    });
    render(<div className="tk-col" style={{ paddingRight: 40 }}><div ref={ref} /><Dropdown onClose={vi.fn()} anchorRef={ref} role="menu"><button type="button">Экспорт</button></Dropdown></div>);
    expect(screen.getByRole('menu').style.left).toBe('680px');
    vi.restoreAllMocks();
  });
});
