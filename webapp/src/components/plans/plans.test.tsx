// @vitest-environment jsdom
// Части планов b20: подписи времени (planDoneModel), плитки пяти потребностей (NeedTiles — одна механика для пустых
// «Планов» и «Что питает»), оценка полоской (NeedScore).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { SetStateAction } from 'react';
import { api, type PracticePlan } from '../../api';
import { MemoryRouter } from 'react-router-dom';
import { PlanCard } from './PlanCard';
import { planWhen, reminderHour } from './planDoneModel';
import { NeedTiles } from './NeedTiles';
import { NeedScore } from './NourishParts';
import { inkVars } from '../history/needInk';
import { REMINDER_OPTIONS } from '../../../../shared/src/practices/usePlanSheetState';

afterEach(cleanup);

describe('planDoneModel', () => {
  it('час — двумя цифрами', () => {
    expect(reminderHour(9)).toBe('09:00');
    expect(reminderHour(19)).toBe('19:00');
  });

  it('когда напомнить — словом и часом; без напоминания — только словом; чужой индекс — пусто', () => {
    const day = REMINDER_OPTIONS.findIndex(o => o.localHour === 13);
    const none = REMINDER_OPTIONS.findIndex(o => o.localHour === null);
    expect(planWhen(day)).toBe('Днём · 13:00');
    expect(planWhen(none)).toBe('Без напоминания');
    expect(planWhen(99)).toBe('');
  });
});

describe('NeedTiles', () => {
  it('пять потребностей плитками; переход без выбранной — без aria-pressed', () => {
    const onPick = vi.fn();
    render(<NeedTiles label="Потребность для плана" onPick={onPick} />);
    const tiles = screen.getAllByRole('button');
    expect(tiles).toHaveLength(5);
    expect(tiles.every(t => !t.hasAttribute('aria-pressed'))).toBe(true);
    fireEvent.click(screen.getByText('Автономия'));
    expect(onPick).toHaveBeenCalledWith('autonomy');
  });

  it('выбор потребности: открытая — aria-pressed и тон глубже, строка меты рисуется у каждой', () => {
    render(<NeedTiles label="Потребность" value="play" onPick={() => {}} meta={id => <i data-meta={id} />} />);
    const on = screen.getAllByRole('button').filter(t => t.getAttribute('aria-pressed') === 'true');
    expect(on).toHaveLength(1);
    expect(on[0].classList.contains('is-on')).toBe(true);
    expect(on[0].textContent).toContain('Спонтанность');
    expect(document.querySelectorAll('[data-meta]')).toHaveLength(5);
  });
});

describe('NeedScore', () => {
  it('оценка — полоской длины n/10, число — для чтения с экрана; вне шкалы — прижата', () => {
    const { container, rerender } = render(<NeedScore id="attachment" score={6} />);
    const bar = container.querySelector('.sk-need-score') as HTMLElement;
    expect(bar.getAttribute('aria-label')).toBe('6/10');
    expect(bar.style.getPropertyValue('--score')).toBe('60%');
    rerender(<NeedScore id="attachment" score={14} />);
    expect((container.querySelector('.sk-need-score') as HTMLElement).getAttribute('aria-label')).toBe('10/10');
  });
  it('полоска — цвет данных своей потребности (inkVars), а не нейтральный --text-sub (ревью g6)', () => {
    const { container } = render(<NeedScore id="limits" score={5} />);
    const bar = container.querySelector('.sk-need-score') as HTMLElement;
    expect(bar.style.getPropertyValue('--need-ink')).toBe(inkVars('limits')['--need-ink']);
    expect(bar.style.getPropertyValue('--need-ink')).not.toBe('var(--text-sub)');
  });
});

describe('PlanCard: убрать план', () => {
  it('подтверждение → DELETE на сервер → строка уходит из списка; отмена ничего не шлёт', async () => {
    const del = vi.spyOn(api, 'deletePlan').mockResolvedValue(undefined as never);
    const plan = { id: 5, needId: 'autonomy', practiceText: 'Позвонить', scheduledDate: '2026-11-06', done: null } as PracticePlan;
    let list: PracticePlan[] | null = [plan];
    const onUpdate = (fn: SetStateAction<PracticePlan[] | null>) => { list = typeof fn === 'function' ? fn(list) : fn; };
    render(<MemoryRouter><PlanCard plan={plan} onUpdate={onUpdate} /></MemoryRouter>);
    fireEvent.click(screen.getByText('Убрать'));
    fireEvent.click(screen.getByText('Отмена'));
    await waitFor(() => expect(screen.queryByText('Убрать план?')).toBeNull());
    expect(del).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Убрать'));
    fireEvent.click(screen.getAllByText('Убрать').at(-1)!);
    await waitFor(() => expect(del).toHaveBeenCalledWith(5));
    await waitFor(() => expect(list).toEqual([]));
  });

  it('закрытый план убрать нельзя', () => {
    const plan = { id: 6, needId: 'autonomy', practiceText: 'x', scheduledDate: '2026-11-06', done: true } as PracticePlan;
    render(<MemoryRouter><PlanCard plan={plan} onUpdate={() => {}} /></MemoryRouter>);
    expect(screen.queryByText('Убрать')).toBeNull();
  });
});
