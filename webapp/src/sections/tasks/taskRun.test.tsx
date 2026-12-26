// @vitest-environment jsdom
// Запуск задания: сразу нужный экран с названием, а после сохранения — только
// то, что ответил сервер. Обычное открытие тех же экранов — без названия.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AddressFormContext } from '../../utils/addressForm';
import { CRISIS_HOTLINE_DISPLAY } from '../../utils/crisisMarkers';
import { SchemaFlashcard } from '../../components/SchemaFlashcard';
import { TasksHub } from './TasksHub';
import { TaskTrackerOverlay } from '../../components/taskRun/TaskTrackerOverlay';
import { idleRun } from '../../components/taskRun/taskRun';

vi.mock('../../api', () => ({
  api: {
    getTasks: vi.fn(), getTaskHistory: vi.fn(), completeTask: vi.fn(), createTask: vi.fn(), trackEvent: vi.fn(),
    updateSettings: vi.fn().mockResolvedValue(undefined), createSchemaDiary: vi.fn(), createModeDiary: vi.fn(),
    getFlashcards: vi.fn(), createFlashcard: vi.fn(),
    getSchemaNotes: vi.fn().mockResolvedValue([]), getModeNotes: vi.fn().mockResolvedValue([]),
    getProfile: vi.fn().mockResolvedValue(null), history: vi.fn().mockResolvedValue([]), getTherapyRelation: vi.fn().mockResolvedValue(null),
  },
  reportClientError: vi.fn(),
}));
import { api } from '../../api';
const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

const TITLE = 'Письмо маме';
const task = (over: object) => ({
  id: 5, userId: 1, assignedBy: 9, type: 'flashcard', text: TITLE, targetDays: null, needId: null,
  dueDate: null, done: null, completedAt: null, createdAt: '2026-10-01T00:00:00Z', doneToday: false, ...over,
});

const wrap = (node: React.ReactNode) => render(
  <AddressFormContext.Provider value={{ form: 'ty', setForm: vi.fn() }}><MemoryRouter>{node}</MemoryRouter></AddressFormContext.Provider>,
);
const openHub = () => wrap(<TasksHub openTaskId={5} onClose={vi.fn()} onOpenTracker={vi.fn()} onOpenChildhoodWheel={vi.fn()} />);
const click = (name: string | RegExp) => act(async () => { fireEvent.click(screen.getByText(name)); });
const type = (placeholder: string, value: string) =>
  fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });

async function fillCard() {
  await click('Уязвимый Ребёнок');
  type('Что хочется сказать себе…', 'Побыть рядом');
  await click('Дальше →');
  await click('Привязанность');
  type('Написать другу, выйти подышать, обнять подушку…', 'выйти подышать');
  await click('Сохранить');
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  mockApi.getTaskHistory.mockResolvedValue([]);
  mockApi.getFlashcards.mockResolvedValue([]);
  mockApi.createFlashcard.mockResolvedValue({});
  mockApi.createSchemaDiary.mockResolvedValue({});
  mockApi.completeTask.mockResolvedValue({ ok: true });
});
afterEach(cleanup);

describe('карточка «Мне плохо» из задания', () => {
  beforeEach(() => { mockApi.getTasks.mockResolvedValue([task({ type: 'flashcard' })]); });

  it('без вступления, с названием; кризисный текст показывает телефон', async () => {
    openHub();
    await screen.findByText('Уязвимый Ребёнок');
    expect(screen.getByText(TITLE)).toBeTruthy();
    expect(screen.queryByText(/разобраться →/)).toBeNull();
    await click('Уязвимый Ребёнок');
    type('Что хочется сказать себе…', 'не хочу жить');
    expect(screen.getByText(CRISIS_HOTLINE_DISPLAY)).toBeTruthy();
  });

  it('«засчитано» — после карточки и отметки на сервере; «Ещё одну» снова без вступления', async () => {
    openHub();
    await screen.findByText('Уязвимый Ребёнок');
    await fillCard();
    expect(mockApi.completeTask).toHaveBeenCalledWith(5, true);
    expect(await screen.findByText('Задание засчитано')).toBeTruthy();
    await click('Ещё одну');
    expect(screen.getByText('Уязвимый Ребёнок')).toBeTruthy();
    expect(screen.queryByText(/разобраться →/)).toBeNull();
  });

  it('карточка не дошла — задание не отмечается, повтор отмечает', async () => {
    mockApi.createFlashcard.mockRejectedValueOnce(new Error('503'));
    openHub();
    await screen.findByText('Уязвимый Ребёнок');
    await fillCard();
    expect(mockApi.completeTask).not.toHaveBeenCalled();
    expect(screen.queryByText('Задание засчитано')).toBeNull();
    await click('Повторить');
    expect(await screen.findByText('Задание засчитано')).toBeTruthy();
  });

  it('отметка не прошла — так и сказано', async () => {
    mockApi.completeTask.mockRejectedValue(new Error('500'));
    openHub();
    await screen.findByText('Уязвимый Ребёнок');
    await fillCard();
    expect(await screen.findByText('Не получилось отметить задание.')).toBeTruthy();
    expect(screen.queryByText('Задание засчитано')).toBeNull();
  });

  it('из меню — со вступлением и без названия задания', () => {
    wrap(<SchemaFlashcard onClose={vi.fn()} />);
    expect(screen.getByText(/разобраться →/)).toBeTruthy();
    expect(screen.queryByText('Задание', { selector: '.ds-label' })).toBeNull();
  });
});

describe('дневниковое задание', () => {
  const streak = (over: object) => task({ type: 'mode_diary', targetDays: 7, progress: 2, ...over });
  const saveThought = async () => {
    fireEvent.click(screen.getByRole('radio', { name: /Просто мысль/ }));
    type('Можно одним предложением. Можно без точки.', 'Устал спорить');
    await click('Сохранить');
  };

  it('mode_diary: тег «Режим» выбран; мысль не выглядит засчитанной; «Ещё одну» остаётся на «Режим»', async () => {
    mockApi.getTasks.mockResolvedValue([streak({})]);
    openHub();
    const mode = await screen.findByRole('radio', { name: /Режим/ });
    expect(mode.getAttribute('aria-checked')).toBe('true');
    expect(screen.getByText(TITLE)).toBeTruthy();
    await saveThought();
    expect(await screen.findByText('Задание: сегодня пока не засчитано. 2 из 7 дней, осталось 5.')).toBeTruthy();
    expect(screen.queryByText(/сегодня засчитано/)).toBeNull();
    await click('Ещё одну');
    expect(screen.getByRole('radio', { name: /Режим/ }).getAttribute('aria-checked')).toBe('true');
    expect(mockApi.completeTask).not.toHaveBeenCalled();
  });

  it('сервер не ответил про серию — так и сказано, повтор показывает дни', async () => {
    mockApi.getTasks.mockResolvedValue([streak({ type: 'diary_streak', doneToday: true })]);
    openHub();
    await screen.findByRole('radio', { name: /Режим/ });
    mockApi.getTasks.mockRejectedValue(new Error('503'));
    await saveThought();
    expect(await screen.findByText('Не получилось проверить, засчиталось ли задание.')).toBeTruthy();
    mockApi.getTasks.mockResolvedValue([streak({ type: 'diary_streak', doneToday: true, progress: 3 })]);
    await click('Повторить');
    expect(await screen.findByText('Задание: сегодня засчитано. 3 из 7 дней, осталось 4.')).toBeTruthy();
  });

  it('серия ушла из открытых выполненной — «Серия закончена»', async () => {
    mockApi.getTasks.mockResolvedValueOnce([streak({ type: 'diary_streak' })]).mockResolvedValue([]);
    mockApi.getTaskHistory.mockResolvedValueOnce([]).mockResolvedValue([streak({ type: 'diary_streak', done: true })]);
    openHub();
    await screen.findByRole('radio', { name: /Режим/ });
    await saveThought();
    expect(await screen.findByText('Задание засчитано. Серия закончена.')).toBeTruthy();
  });
});

describe('трекер из задания', () => {
  const streak = task({ type: 'tracker_streak', targetDays: 7, progress: 3, doneToday: true });
  const overlay = (run: boolean) => wrap(
    <TaskTrackerOverlay taskRun={run ? idleRun(streak) : null} needs={[{ id: 'attachment', emoji: '', title: '', chartLabel: 'Привязанность' }]}
      ratings={{ attachment: 6 }} onChange={vi.fn()} onSaved={vi.fn()} onClose={vi.fn()} />,
  );

  it('название и дни серии с сервера; обычное открытие — без них', async () => {
    mockApi.getTasks.mockResolvedValue([streak]);
    overlay(true);
    expect(await screen.findByText('Задание: сегодня засчитано. 3 из 7 дней, осталось 4.')).toBeTruthy();
    expect(screen.getByText(TITLE)).toBeTruthy();
    cleanup();
    overlay(false);
    expect(screen.queryByText(TITLE)).toBeNull();
  });
});
