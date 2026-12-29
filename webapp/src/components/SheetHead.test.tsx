// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SheetHead } from './SheetHead';

afterEach(cleanup);

describe('SheetHead: закрытие по виду листа', () => {
  it.each([['page', 'Назад'], ['sheet', 'Закрыть'], ['panel', 'Закрыть']] as const)('%s — одна кнопка «%s»', (kind, name) => {
    const onBack = vi.fn();
    render(<SheetHead kind={kind} title="Схемы" onBack={onBack} />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name }));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Схемы' })).toBeTruthy();
  });

  it('подпись заменяет заголовок, но не на полном экране', () => {
    const { rerender } = render(<SheetHead kind="panel" title="Режим" label="Про клиента" onBack={() => {}} />);
    expect(screen.queryByRole('heading')).toBeNull();
    rerender(<SheetHead kind="page" title="Режим" label="Про клиента" onBack={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Режим' })).toBeTruthy();
  });

  it('без имени остаётся одна полоса с «Назад»', () => {
    render(<SheetHead kind="page" onBack={() => {}} />);
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByRole('button', { name: 'Назад' })).toBeTruthy();
  });
});
