// @vitest-environment jsdom
// Экран «Готово» трекера: заголовок и один следующий шаг по реальным дням; прошлый день — без пути и разбора.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CompletionScreen } from './CompletionScreen';
import { api } from '../../api';
import { plainText } from '../../test-support/plainText';
import { shiftCalendarDay } from '../../../../shared/src/utils/calendarDate';
import { todayStr } from '../../../../shared/src/utils/format';
import type { Need } from '../../types';

vi.mock('../../api', () => ({
  api: { trackEvent: vi.fn(), history: vi.fn(), getJourney: vi.fn(), getModeDiary: vi.fn() },
  reportClientError: vi.fn(),
}));
vi.mock('../../share/DayShareButton', () => ({ DayShareButton: () => null }));

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const IDS = ['attachment', 'autonomy', 'expression', 'play', 'limits'];
const NEEDS: Need[] = IDS.map((id) => ({ id, emoji: '', title: id, chartLabel: id }));
const LOW = { attachment: 2, autonomy: 8, expression: 7, play: 6, limits: 8 };
const past = (n: number) => Array.from({ length: n }, (_, i) => ({ date: shiftCalendarDay(todayStr(), -(i + 1)), ratings: LOW }));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  mock.history.mockResolvedValue([]);
  mock.getJourney.mockResolvedValue({ counts: { trackerDays: 0, cases: 0 }, items: [] });
  mock.getModeDiary.mockResolvedValue([]);
});
afterEach(cleanup);

function renderDone(over: Partial<Parameters<typeof CompletionScreen>[0]> = {}) {
  const props = {
    needs: NEEDS, effectiveRatings: LOW, isBackfill: false, goBack: vi.fn(), onReview: vi.fn(),
    onOpenCase: vi.fn(), onOpenPractice: vi.fn(), ...over,
  };
  render(<MemoryRouter><CompletionScreen {...props} /></MemoryRouter>);
  return props;
}
const title = async (text: string) => {
  await screen.findByRole('button', { name: 'Мне нужен человек' });
  await vi.waitFor(() => expect(plainText(screen.getByRole('heading', { level: 1 }))).toBe(text));
};

describe('CompletionScreen', () => {
  it('обычный день: заголовок, «что это», шаг пути, «Готово» и тихий вход в разбор', async () => {
    const p = renderDone();
    await title('Меньше всего сегодня привязанности');
    expect(plainText(screen.getByText(/^Это/))).toBe('Это безопасность и связь.');
    expect(await screen.findByText('Мой путь · 1 из 5')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Разобрать момент' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Готово' }));
    expect(p.goBack).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Что-то задело сейчас? Разобрать →' }));
    vi.mocked(p.goBack).mock.lastCall![0]();
    expect(p.onOpenCase).toHaveBeenCalledWith(undefined);
    expect(mock.trackEvent).toHaveBeenCalledWith('done_next_step', { from: 'tracker', to: 'case' });
  });

  it('третий день подряд: одна кнопка «Разобрать момент» и ссылка на шаг для себя', async () => {
    mock.history.mockResolvedValue(past(2));
    const p = renderDone();
    await title('Привязанности не хватает третий день');
    expect(screen.queryByRole('button', { name: 'Готово' })).toBeNull();
    expect(screen.queryByText(/^Это/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Разобрать момент' }));
    vi.mocked(p.goBack).mock.lastCall![0]();
    expect(p.onOpenCase).toHaveBeenCalledWith('attachment'); // разбор начинается с того, чего не хватает
    fireEvent.click(screen.getByRole('button', { name: 'Сначала сделать что-то для себя' }));
    expect(p.onOpenPractice).toHaveBeenCalledWith('attachment');
  });

  it('с терапевтом «Мой путь» не показывается', async () => {
    localStorage.setItem('therapy_contact_url', '');
    localStorage.setItem('therapy_contact_name', 'терапевту');
    renderDone();
    await title('Меньше всего сегодня привязанности');
    expect(screen.queryByText(/Мой путь/)).toBeNull();
  });

  it('прошлый день: дата в заголовке, без пути, разбора и истории прошлых дней', async () => {
    renderDone({ isBackfill: true, date: '2026-07-10', onOpenCase: undefined });
    await title('Меньше всего 10 июля привязанности');
    expect(screen.queryByText(/Мой путь/)).toBeNull();
    expect(screen.queryByRole('button', { name: /Разобрать/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Готово' })).toBeTruthy();
    expect(mock.history).not.toHaveBeenCalled();
  });

  it('оценки в офлайн-очереди: строка статуса через glue — предлоги не висят в конце строки', () => {
    renderDone({ effectiveRatings: {}, queued: true });
    const status = screen.getByText(/не дошли/).textContent ?? '';
    expect(status.replace(/\u00a0/g, ' ')).toContain('Оценки пока не дошли до сервера');
    expect(status).toContain('до\u00a0сервера');
    expect(status).toContain('на\u00a0этом');
  });
});
