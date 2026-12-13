// @vitest-environment jsdom
// «Встречи» в шапке: eyebrow с датой и относительным временем, «Изменить» раскрывает под строкой один редактор, «Готово»
// сворачивает; смена клиента сворачивает; «⋯» несёт редкие действия.
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ClientHeader } from './ClientHeader';
import type { TherapyClientSummary } from '../../api';
import { makeClientDetail } from './clientDetail.test-helpers';
import { meetingDaysPhrase } from './meetingDaysPhrase';
import { todayStr } from '../../utils/format';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(2026, 11, 3, 12, 0, 0)); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

const client = (over: Record<string, unknown> = {}) =>
  ({ telegramId: 7, urlCode: 'aaaaaaah', name: 'Анна', clientAlias: null, streak: 0, meetingDays: [], nextSession: null, therapyStartDate: null, memo: null, ...over }) as unknown as TherapyClientSummary;
const renderHeader = (c: TherapyClientSummary, over = {}) =>
  render(<MemoryRouter><ClientHeader selectedClient={c} detail={makeClientDetail(over)} switchView={vi.fn()} /></MemoryRouter>);
const eyebrow = (container: HTMLElement) => container.querySelector('.tk-eyebrow') as HTMLElement;

describe('meetingDaysPhrase', () => {
  it('один день — «по субботам», несколько — короткие имена в порядке недели', () => {
    expect(meetingDaysPhrase([6])).toBe('по субботам');
    expect(meetingDaysPhrase([0])).toBe('по воскресеньям');
    expect(meetingDaysPhrase([5, 2])).toBe('по вт и пт');
    expect(meetingDaysPhrase([5, 3, 1])).toBe('по пн, ср и пт');
    expect(meetingDaysPhrase([])).toBe('');
    expect(meetingDaysPhrase(undefined)).toBe('');
  });
});

describe('eyebrow встречи', () => {
  it('дата и относительное время; «Изменить» раскрывает редактор под строкой, «Готово» сворачивает', () => {
    const { container } = renderHeader(client({ nextSession: '2026-12-05T07:00' }));
    expect(todayStr()).toBe('2026-12-03');
    expect(eyebrow(container).textContent).toBe('Встреча · Сб, 5 дек · 07:00послезавтраИзменить');
    expect(container.querySelector('.tk-meet-editor')).toBeNull();
    fireEvent.click(within(eyebrow(container)).getByRole('button', { name: 'Изменить' }));
    const editor = container.querySelector('.tk-meet-editor') as HTMLElement;
    expect(within(editor).getAllByText(/Следующая сессия|Дни встреч|Начало терапии/).length).toBe(3);
    expect(within(eyebrow(container)).queryByRole('button', { name: 'Изменить' })).toBeNull();
    fireEvent.click(within(editor).getByRole('button', { name: 'Готово' }));
    expect(container.querySelector('.tk-meet-editor')).toBeNull();
    expect(within(eyebrow(container)).getByRole('button', { name: 'Изменить' })).toBeTruthy();
  });

  it('встречи не настроены — «Указать» раскрывает редактор с открытой датой сессии', () => {
    const setEditingNextSession = vi.fn();
    const setLocalNextSession = vi.fn();
    const { container } = renderHeader(client(), { setEditingNextSession, setLocalNextSession });
    expect(eyebrow(container).textContent).toBe('Встречи не настроеныУказать');
    fireEvent.click(screen.getByRole('button', { name: 'Указать' }));
    expect(setEditingNextSession).toHaveBeenCalledWith(true);
    expect(setLocalNextSession).toHaveBeenCalledWith('');
    expect(container.querySelector('.tk-meet-editor')).not.toBeNull();
  });

  it('даты нет, задано только начало терапии — «Встречи · Изменить» без выдуманной даты', () => {
    const { container } = renderHeader(client({ therapyStartDate: '2026-01-10' }));
    expect(eyebrow(container).textContent).toBe('ВстречиИзменить');
  });

  it('дни встреч без даты — встреча на ближайший такой день, дни — в подписи под именем', () => {
    const { container } = renderHeader(client({ meetingDays: [6] }));
    expect(eyebrow(container).textContent).toBe('Встреча · Сб, 5 декпослезавтраИзменить');
    expect(container.querySelector('.tk-meta')!.textContent).toBe('в приложении · по субботам');
  });

  it('смена клиента сворачивает редактор', () => {
    const detail = makeClientDetail();
    const { container, rerender } = render(<MemoryRouter><ClientHeader selectedClient={client({ meetingDays: [6] })} detail={detail} switchView={vi.fn()} /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Изменить' }));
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
    expect(menu()).toEqual(['Добавить о клиенте', 'Запросить тест на схемы', 'Экспорт концепта ✓', 'Переименовать', 'Удалить клиента']);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Запросить тест на схемы' }));
    expect(setClientTab).toHaveBeenCalledWith('ysq');
    fireEvent.click(screen.getByRole('button', { name: 'Действия с карточкой' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Экспорт концепта ✓' }));
    expect(handleExport).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Действия с карточкой' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Добавить о клиенте' }));
    expect(setMemoOpenedFor).toHaveBeenCalledWith('aaaaaaah');
    expect(setClientTab).toHaveBeenLastCalledWith('overview');
  });

  it('офлайн, пустой концепт, заметка уже есть — только «Переименовать» и «Удалить клиента»', () => {
    renderHeader(client({ telegramId: -3, urlCode: 'nnnnnnnd', offline: true, memo: 'врач' }), { exportEmpty: true });
    fireEvent.click(screen.getByRole('button', { name: 'Действия с карточкой' }));
    expect(menu()).toEqual(['Переименовать', 'Удалить клиента']);
  });
});
