// @vitest-environment jsdom
// Шов «открытое задание терапевта → карточка на «Сегодня» → «Начать» → экран с названием».
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AddressFormContext } from '../../utils/addressForm';
import { TodaySection } from '../TodaySection';
import { MARKED_MS, useTodayTask } from './useTodayTask';
import { WHY_SEEN_KEY } from './whySeen';
import { plain } from '../../test-support/plainText';

vi.mock('../../api', () => ({
  api: {
    getTasks: vi.fn(), getTaskHistory: vi.fn(), completeTask: vi.fn(), createTask: vi.fn(), trackEvent: vi.fn(),
    getRemovableTaskIds: vi.fn(), createFlashcard: vi.fn().mockResolvedValue({}),
    updateSettings: vi.fn().mockResolvedValue(undefined), getFlashcards: vi.fn().mockResolvedValue([]),
    getSchemaNotes: vi.fn().mockResolvedValue([]), getModeNotes: vi.fn().mockResolvedValue([]),
    getSchemaDiary: vi.fn().mockResolvedValue([]), getModeDiary: vi.fn().mockResolvedValue([]),
    getGratitudeDiary: vi.fn().mockResolvedValue([]), getProfile: vi.fn().mockResolvedValue(null),
    history: vi.fn().mockResolvedValue([]), getTherapyRelation: vi.fn().mockResolvedValue(null),
  },
  reportClientError: vi.fn(),
}));
import { api } from '../../api';
const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

const task = (id: number, over: object = {}) => ({
  id, assignedBy: 'therapist', type: 'flashcard', text: `Письмо ${id}`, targetDays: null, needId: null,
  dueDate: null, done: null, completedAt: null, createdAt: `2026-10-0${id}T00:00:00Z`, ...over,
});

const onOpenTaskTracker = vi.fn();
const renderToday = () => render(
  <AddressFormContext.Provider value={{ form: 'ty', setForm: vi.fn() }}><MemoryRouter>
    <TodaySection needs={[]} ratings={{}} onOpenSchema={vi.fn()} onOpenTracker={vi.fn()}
      onOpenTaskTracker={onOpenTaskTracker} onOpenChildhoodWheel={vi.fn()} />
  </MemoryRouter></AddressFormContext.Provider>,
);
const card = () => screen.findByRole('region', { name: 'Задание от терапевта' });
const click = (name: string) => act(async () => { fireEvent.click(screen.getByRole('button', { name })); });

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  localStorage.setItem(WHY_SEEN_KEY, '1');
  mockApi.getTaskHistory.mockResolvedValue([]);
  mockApi.getRemovableTaskIds.mockResolvedValue([]);
  mockApi.completeTask.mockResolvedValue({ ok: true });
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('«Сегодня» с заданием терапевта', () => {
  it('длинное задание показано целиком: кегль меньше, без «Читать целиком»', async () => {
    const text = 'Записать по пунктам, что известно точно, а что додумано, '.repeat(6).trim();
    mockApi.getTasks.mockResolvedValue([task(1, { text })]);
    renderToday();
    const title = (await card()).querySelector('h2')!;
    expect(plain(title.textContent ?? '')).toBe(plain(text));
    expect(title.className).toBe('tk-title tk-title--long');
    expect(screen.queryByRole('button', { name: 'Читать целиком' })).toBeNull();
  });

  it('«Начать» открывает упражнение с названием задания и считается', async () => {
    mockApi.getTasks.mockResolvedValue([task(1)]);
    renderToday();
    expect((await card()).textContent).toContain('Письмо 1');
    await click('Начать →');
    expect(await screen.findByText('Уязвимый Ребёнок')).toBeTruthy();
    expect(screen.getAllByText('Письмо 1').length).toBeGreaterThan(1);
    expect(mockApi.trackEvent).toHaveBeenCalledWith('home_tile', { tile: 'task' });
  });

  it('сохранённое задание уходит с карточки, даже если список не перечитался', async () => {
    mockApi.getTasks.mockResolvedValueOnce([task(1, { type: 'belief_check' }), task(2)]).mockRejectedValue(new Error('503'));
    let launch: { complete: () => void } | null = null;
    function Probe() {
      const todo = useTodayTask(0, { onOpenTracker: vi.fn(), onOpenChildhoodWheel: vi.fn() });
      launch = todo.launcher;
      return <button onClick={() => todo.task && todo.start(todo.task)}>{todo.task?.text ?? 'пусто'}</button>;
    }
    render(<Probe />);
    fireEvent.click(await screen.findByText('Письмо 1'));
    await act(async () => { launch!.complete(); });
    expect(await screen.findByText('Письмо 2')).toBeTruthy();
  });

  it('задание терапевта, с которым связи больше нет, карточку не занимает', async () => {
    mockApi.getTasks.mockResolvedValue([task(1)]);
    mockApi.getRemovableTaskIds.mockResolvedValue([1]);
    renderToday();
    await act(async () => {});
    expect(screen.queryByRole('region', { name: 'Задание от терапевта' })).toBeNull();
  });

  it('серия трекера уходит в трекер вместе с заданием', async () => {
    mockApi.getTasks.mockResolvedValue([task(1, { type: 'tracker_streak', targetDays: 7, progress: 3 })]);
    renderToday();
    expect((await card()).textContent).toContain('3 из 7 дней');
    await click('Начать →');
    expect(onOpenTaskTracker).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }));
  });

  it('трекер и дневник тише: без описаний и второй кнопки', async () => {
    mockApi.getTasks.mockResolvedValue([task(1)]);
    renderToday();
    await card();
    expect(screen.getByText('Ещё не отмечено · ≈1 мин')).toBeTruthy();
    expect(screen.queryByText('Отметить состояние →')).toBeNull();
    expect(screen.queryByText('Разобрать то, что задело.')).toBeNull();
  });

  it('«Ещё 2 задания» открывает список заданий', async () => {
    mockApi.getTasks.mockResolvedValue([task(1), task(2), task(3)]);
    renderToday();
    await card();
    await click('Ещё 2 задания →');
    expect(await screen.findByRole('heading', { name: 'Задания' })).toBeTruthy();
    expect(mockApi.trackEvent).toHaveBeenCalledWith('home_tile', { tile: 'tasks_all' });
  });

  it('подсказка по экрану при карточке начинает с трекера и проходит те же шаги', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      { top: 100, left: 16, width: 300, height: 76, right: 316, bottom: 176 } as DOMRect);
    mockApi.getTasks.mockResolvedValue([task(1)]);
    renderToday();
    await card();
    await click('Зачем это?');
    expect(await screen.findByRole('dialog', { name: 'Трекер' })).toBeTruthy();
    expect(screen.getByText('Шаг 1 из 3')).toBeTruthy();
    vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockRestore();
  });

  it('одно задание — строки «Ещё» нет; сбой загрузки — прежний экран', async () => {
    mockApi.getTasks.mockResolvedValue([task(1)]);
    renderToday();
    await card();
    expect(screen.queryByRole('button', { name: /^Ещё \d/ })).toBeNull();
    cleanup();
    mockApi.getTasks.mockRejectedValue(new Error('500'));
    renderToday();
    await act(async () => {});
    expect(screen.queryByRole('region', { name: 'Задание от терапевта' })).toBeNull();
    expect(screen.getByText('Отметить состояние →')).toBeTruthy();
  });

  it('повторный показ: пока грузится — силуэт на месте карточки, без выдуманного', async () => {
    mockApi.getTasks.mockResolvedValue([task(1)]);
    renderToday();
    await card();
    cleanup();
    mockApi.getTasks.mockReturnValue(new Promise(() => {}));
    renderToday();
    expect(document.querySelector('.tk-card--loading')).toBeTruthy();
    expect(screen.queryByText('Письмо 1')).toBeNull();
  });
});

describe('«Своё задание»: «Готово»', () => {
  const custom = (id: number) => task(id, { type: 'custom' });

  it('на время запроса недоступна; после ответа «засчитано» и следующее задание', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let accept = () => {};
    mockApi.completeTask.mockReturnValue(new Promise<void>(res => { accept = res; }));
    mockApi.getTasks.mockResolvedValue([custom(1), custom(2)]);
    renderToday();
    await card();
    await click('Готово');
    expect((screen.getByRole('button', { name: 'Готово' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByText('Задание засчитано')).toBeNull();
    mockApi.getTasks.mockResolvedValue([custom(2)]);
    await act(async () => { accept(); });
    expect(await screen.findByText('Задание засчитано')).toBeTruthy();
    expect((await card()).textContent).toContain('Письмо 1');
    await act(async () => { await vi.advanceTimersByTimeAsync(MARKED_MS); });
    expect((await card()).textContent).toContain('Письмо 2');
    expect(mockApi.completeTask).toHaveBeenCalledWith(1, true);
  });

  it('сбой — ошибка видна, «засчитано» нет, кнопка снова доступна', async () => {
    mockApi.completeTask.mockRejectedValue(new Error('500'));
    mockApi.getTasks.mockResolvedValue([custom(1)]);
    renderToday();
    await card();
    await click('Готово');
    expect(plain(screen.getByRole('alert').textContent!)).toContain('Не удалось сохранить');
    expect(screen.queryByText('Задание засчитано')).toBeNull();
    expect((screen.getByRole('button', { name: 'Готово' }) as HTMLButtonElement).disabled).toBe(false);
  });
});
