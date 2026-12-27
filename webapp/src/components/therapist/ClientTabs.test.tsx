// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { ClientTabs } from './ClientTabs';
import type { ClientDetail, ClientTab } from './clientSheetTypes';
import type { TherapyClientSummary } from '../../api';
import { makeClientDetail } from './clientDetail.test-helpers';

afterEach(cleanup);

const account = { telegramId: 1, urlCode: 'aaaaaaah', offline: false } as unknown as TherapyClientSummary;
const virtual = { ...account, offline: true } as TherapyClientSummary;
const detailWith = (clientTab: ClientTab, over: Partial<ClientDetail> = {}) => makeClientDetail({ clientTab, selectedClient: account, ...over });
const names = (list: string) => within(screen.getByRole('tablist', { name: list })).getAllByRole('tab').map((t) => t.textContent);

describe('ClientTabs', () => {
  it('с аккаунтом — пять вкладок, второго ряда вне «Схем и плана» нет', () => {
    render(<ClientTabs detail={detailWith('overview')} />);
    expect(names('Разделы карточки')).toEqual(['Обзор', 'Сессии', 'Задания', 'Схемы и план', 'Записи']);
    expect(screen.queryByRole('tablist', { name: 'Схемы и план' })).toBeNull();
  });

  it('без аккаунта и без данных — четыре вкладки и без «Теста»', () => {
    render(<ClientTabs detail={detailWith('concept', { selectedClient: virtual })} />);
    expect(names('Разделы карточки')).toEqual(['Обзор', 'Сессии', 'Задания', 'Схемы и план']);
    expect(names('Схемы и план')).toEqual(['Концептуализация', 'План', 'Карты']);
  });

  it('внутри «Схем и плана» — четыре раздела, выбраны и верхняя, и своя', () => {
    const detail = detailWith('ysq');
    render(<ClientTabs detail={detail} />);
    expect(names('Схемы и план')).toEqual(['Концептуализация', 'План', 'Карты', 'Тест']);
    expect(screen.getByRole('tab', { name: 'Схемы и план' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tab', { name: 'Тест' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.click(screen.getByRole('tab', { name: 'Карты' }));
    expect(detail.setClientTab).toHaveBeenCalledWith('mode_map');
  });

  it('«Схемы и план» открывает концептуализацию; повторный тап не уводит из открытого раздела', () => {
    const setClientTab = vi.fn();
    const { rerender } = render(<ClientTabs detail={detailWith('overview', { setClientTab })} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Схемы и план' }));
    expect(setClientTab).toHaveBeenCalledWith('concept');
    setClientTab.mockClear();
    rerender(<ClientTabs detail={detailWith('plan', { setClientTab })} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Схемы и план' }));
    expect(setClientTab).not.toHaveBeenCalled();
  });

  it('число — только у вкладки, где есть что считать', () => {
    const clientTasks = [{ done: null }, { done: null }] as ClientDetail['clientTasks'];
    render(<ClientTabs detail={detailWith('overview', { clientTasks })} />);
    expect(screen.getByRole('tab', { name: /^Задания/ }).querySelector('.lt-count')!.textContent).toBe('2');
    expect(screen.getByRole('tab', { name: 'Сессии' }).querySelector('.lt-count')).toBeNull();
  });
});
