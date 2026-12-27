// @vitest-environment jsdom
// «Встречи» в шапке: «Сегодня, 18:00» — кнопка, раскрывающая под шапкой один редактор, «Готово»
// сворачивает; смена клиента сворачивает; «⋯» несёт редкие действия.
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ClientHeader } from './ClientHeader';
import type { TherapyClientSummary } from '../../api';
import { makeClientDetail } from './clientDetail.test-helpers';
import { headerMeetingLabel } from './headerMeetingLabel';
import { todayStr } from '../../utils/format';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(2026, 11, 3, 12, 0, 0)); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

const client = (over: Record<string, unknown> = {}) =>
  ({ telegramId: 7, urlCode: 'aaaaaaah', name: 'Анна', clientAlias: null, streak: 0, meetingDays: [], nextSession: null, therapyStartDate: null, memo: null, ...over }) as unknown as TherapyClientSummary;
const renderHeader = (c: TherapyClientSummary, over = {}) =>
  render(<MemoryRouter><ClientHeader selectedClient={c} detail={makeClientDetail(over)} switchView={vi.fn()} /></MemoryRouter>);
const when = (container: HTMLElement) => container.querySelector('.tk-when') as HTMLElement;

describe('встреча в шапке', () => {
  it('сегодня, завтра и дальше — словами; без времени — только день', () => {
    expect(headerMeetingLabel('2026-12-03T18:00', '2026-12-03')).toBe('Сегодня, 18:00');
    expect(headerMeetingLabel('2026-12-04T07:00', '2026-12-03')).toBe('Завтра, 07:00');
    expect(headerMeetingLabel('2026-12-05T07:00', '2026-12-03')).toBe('Сб, 5 декабря, 07:00');
    expect(headerMeetingLabel('2026-12-05', '2026-12-03')).toBe('Сб, 5 декабря');
  });

  it('год — только у далёкой встречи не этого года', () => {
    expect(headerMeetingLabel('2027-01-09T07:00', '2026-12-03')).toBe('Сб, 9 января, 07:00');
    expect(headerMeetingLabel('2028-03-15T18:30', '2026-12-03')).toBe('Ср, 15 марта 2028, 18:30');
    expect(headerMeetingLabel('2026-12-05', '2026-01-03')).toBe('Сб, 5 декабря');
  });

  it('дата — сама кнопка: раскрывает редактор под шапкой, «Готово» сворачивает; «Изменить» отдельно нет', () => {
    const { container } = renderHeader(client({ nextSession: '2026-12-05T07:00' }));
    expect(todayStr()).toBe('2026-12-03');
    expect(when(container).textContent).toBe('Сб, 5 декабря, 07:00');
    expect(container.querySelector('.tk-meet-editor')).toBeNull();
    const button = screen.getByRole('button', { name: 'Сб, 5 декабря, 07:00' });
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    const editor = container.querySelector('.tk-meet-editor') as HTMLElement;
    expect(within(editor).getAllByText(/Следующая сессия|Дни встреч|Начало терапии/).length).toBe(3);
    fireEvent.click(within(editor).getByRole('button', { name: 'Готово' }));
    expect(container.querySelector('.tk-meet-editor')).toBeNull();
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('встречи не настроены — «Указать встречу» раскрывает редактор с открытой датой сессии', () => {
    const setEditingNextSession = vi.fn();
    const setLocalNextSession = vi.fn();
    const { container } = renderHeader(client(), { setEditingNextSession, setLocalNextSession });
    expect(when(container).textContent).toBe('Указать встречу');
    fireEvent.click(screen.getByRole('button', { name: 'Указать встречу' }));
    expect(setEditingNextSession).toHaveBeenCalledWith(true);
    expect(setLocalNextSession).toHaveBeenCalledWith('');
    expect(container.querySelector('.tk-meet-editor')).not.toBeNull();
  });

  it('задано только начало терапии — «Указать встречу» без выдуманной даты, редактор без открытого поля', () => {
    const setEditingNextSession = vi.fn();
    const { container } = renderHeader(client({ therapyStartDate: '2026-01-10' }), { setEditingNextSession });
    fireEvent.click(screen.getByRole('button', { name: 'Указать встречу' }));
    expect(setEditingNextSession).not.toHaveBeenCalled();
    expect(container.querySelector('.tk-meet-editor')).not.toBeNull();
  });

  it('дни встреч без даты — ближайший такой день; под именем строки нет', () => {
    const { container } = renderHeader(client({ meetingDays: [6] }));
    expect(when(container).textContent).toBe('Сб, 5 декабря');
    expect(container.querySelector('.tk-badges')).toBeNull();
  });

  it('смена клиента сворачивает редактор', () => {
    const detail = makeClientDetail();
    const { container, rerender } = render(<MemoryRouter><ClientHeader selectedClient={client({ meetingDays: [6] })} detail={detail} switchView={vi.fn()} /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Сб, 5 декабря' }));
    expect(container.querySelector('.tk-meet-editor')).not.toBeNull();
    rerender(<MemoryRouter><ClientHeader selectedClient={client({ telegramId: 8, urlCode: 'aaaaaaaj', meetingDays: [6] })} detail={detail} switchView={vi.fn()} /></MemoryRouter>);
    expect(container.querySelector('.tk-meet-editor')).toBeNull();
  });
});

describe('«⋯» шапки: редкие действия', () => {
  const menu = () => screen.getAllByRole('menuitem').map(el => el.textContent);
  it('онлайн-клиент, заметка пуста: добавить о клиенте, тест на схемы, экспорт; пункты зовут свои обработчики', () => {
    const setClientTab = vi.fn(); const handleExport = vi.fn(); const setMemoOpenedFor = vi.fn();
    renderHeader(client(), { setClientTab, handleExport, setMemoOpenedFor, exportCopied: true });
    fireEvent.click(screen.getByRole('button', { name: 'Действия с карточкой' }));
    expect(menu()).toEqual(['Выдать задание', 'Добавить о клиенте', 'Запросить тест на схемы', 'Экспорт концептуализации ✓', 'Переименовать', 'Удалить клиента']);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Запросить тест на схемы' }));
    expect(setClientTab).toHaveBeenCalledWith('ysq');
    fireEvent.click(screen.getByRole('button', { name: 'Действия с карточкой' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Экспорт концептуализации ✓' }));
    expect(handleExport).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Действия с карточкой' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Добавить о клиенте' }));
    expect(setMemoOpenedFor).toHaveBeenCalledWith('aaaaaaah');
    expect(setClientTab).toHaveBeenLastCalledWith('overview');
  });

  it('офлайн, пустой концепт, заметка уже есть — задание, приглашение и переименование с удалением', () => {
    renderHeader(client({ telegramId: -3, urlCode: 'nnnnnnnd', offline: true, memo: 'врач' }), { exportEmpty: true });
    fireEvent.click(screen.getByRole('button', { name: 'Действия с карточкой' }));
    expect(menu()).toEqual(['Выдать задание', 'Пригласить в приложение', 'Переименовать', 'Удалить клиента']);
  });
});
