// @vitest-environment jsdom
// practiceCountLabel + подвал завершённой практики: держит правило «никаких
// хардкод-заглушек вместо реальных данных» (null/0/отрицательное — счётчик
// не показывается, а не выдуманный ноль) и точные формы русского
// плюрализма — их легко сломать одной цифрой (11 — исключение из общего
// правила «1→one»).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { PracticeDoneFooter } from './PracticeDoneFooter';
import { practiceCountLabel } from './practiceCountLabel';
import { PracticeDoneFooterSite } from './PracticeDoneFooterSite';

afterEach(() => cleanup());

describe('practiceCountLabel', () => {
  it('null для null — ещё не известно, показывать нечего', () => {
    expect(practiceCountLabel(null)).toBeNull();
  });

  it('null для 0 и для отрицательных — не выдуманный счётчик', () => {
    expect(practiceCountLabel(0)).toBeNull();
    expect(practiceCountLabel(-1)).toBeNull();
    expect(practiceCountLabel(-5)).toBeNull();
  });

  it.each<[number, string]>([
    [1, 'прошли 1 раз'],
    [3, 'прошли 3 раза'],
    [5, 'прошли 5 раз'],
    [11, 'прошли 11 раз'],
    [21, 'прошли 21 раз'],
    [22, 'прошли 22 раза'],
  ])('%i → "%s"', (count, expected) => {
    expect(practiceCountLabel(count)).toBe(expected);
  });
});

describe('PracticeDoneFooter — счётчик', () => {
  it('скрыт, когда count — null (ещё не загружен)', () => {
    render(<PracticeDoneFooter count={null} onShare={vi.fn()} />);
    expect(screen.queryByText(/Пройдено уже/)).toBeNull();
  });

  it('скрыт при count=0 — не выдуманный ноль', () => {
    render(<PracticeDoneFooter count={0} onShare={vi.fn()} />);
    expect(screen.queryByText(/Пройдено уже/)).toBeNull();
  });

  it('показывается при положительном значении, форма плюрализма верная', () => {
    render(<PracticeDoneFooter count={3} onShare={vi.fn()} />);
    expect(screen.getByText(/Пройдено уже 3 раза/)).toBeTruthy();
  });
});

describe('PracticeDoneFooter — колбэки', () => {
  it('onShown зовётся ровно один раз при показе подвала', () => {
    const onShown = vi.fn();
    render(
      <PracticeDoneFooter count={1} onShare={vi.fn()} onShown={onShown} />,
    );
    expect(onShown).toHaveBeenCalledTimes(1);
  });

  it('«Поделиться» зовёт onShare', () => {
    const onShare = vi.fn();
    render(<PracticeDoneFooter count={1} onShare={onShare} />);
    fireEvent.click(screen.getByText('Поделиться'));
    expect(onShare).toHaveBeenCalledTimes(1);
  });
});

describe('PracticeDoneFooterSite', () => {
  it('ссылка «поделиться →» зовёт onShare, счётчик — подписью', () => {
    const onShare = vi.fn();
    render(<PracticeDoneFooterSite count={3} onShare={onShare} />);
    expect(screen.getByText(/Пройдено уже 3 раза/)).toBeTruthy();
    expect(screen.queryByText('Поделиться')).toBeNull();
    fireEvent.click(screen.getByText('поделиться →'));
    expect(onShare).toHaveBeenCalledTimes(1);
  });

  it('без счётчика (null) — подписи нет, ссылка есть', () => {
    render(<PracticeDoneFooterSite count={null} onShare={vi.fn()} />);
    expect(screen.queryByText(/Пройдено уже/)).toBeNull();
    expect(screen.getByText('поделиться →')).toBeTruthy();
  });

  it('ноль заходов — делиться нечем: ссылки нет', () => {
    render(<PracticeDoneFooterSite count={0} onShare={vi.fn()} />);
    expect(screen.queryByText('поделиться →')).toBeNull();
  });

  it('«поделиться» без счётчика — с начала строки; packed — сразу за счётчиком', () => {
    const { container, rerender } = render(
      <PracticeDoneFooterSite count={null} onShare={vi.fn()} />,
    );
    const foot = () => container.querySelector<HTMLElement>('.pf-foot')!;
    const link = () => screen.getByText('поделиться →');
    expect(link().style.marginLeft).toBe('');
    expect(foot().style.justifyContent).toBe('space-between'); // одна ссылка встаёт в начало строки
    rerender(<PracticeDoneFooterSite count={3} onShare={vi.fn()} packed />);
    expect(foot().style.justifyContent).toBe('flex-start');
  });

  it('onShown зовётся один раз при показе', () => {
    const onShown = vi.fn();
    render(
      <PracticeDoneFooterSite count={1} onShare={vi.fn()} onShown={onShown} />,
    );
    expect(onShown).toHaveBeenCalledTimes(1);
  });
});
