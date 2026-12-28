// @vitest-environment jsdom
// Главная «Сегодня»: три плитки (трекер / Что случилось / дневник) и «Зачем это?».
// Карточка задания терапевта — today/TodayTask.test.tsx, список — tasks/TasksHub.test.tsx,
// мост к терапевту — MoreSection.test.tsx. Только реальные данные: на чистом
// аккаунте — «Ещё не заполнен», а не выдуманные цифры.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AddressFormContext } from '../utils/addressForm';
import { TodaySection } from './TodaySection';
import { WHY_SEEN_KEY } from './today/whySeen';

vi.mock('../components/exercises/FlashcardEx', () => ({
  SchemaEx: (p: { onBack: () => void; initialSchemaId?: string; onComplete?: () => void }) => (
    <div data-testid="schema-ex">
      <div data-testid="schema-ex-id">{p.initialSchemaId}</div>
      <button onClick={p.onBack}>Назад</button>
      <button onClick={() => p.onComplete?.()}>Завершить карточку схемы</button>
    </div>
  ),
  ModeEx: (p: { onBack: () => void; initialModeId?: string; onComplete?: () => void }) => (
    <div data-testid="mode-ex">
      <div data-testid="mode-ex-id">{p.initialModeId}</div>
      <button onClick={p.onBack}>Назад</button>
      <button onClick={() => p.onComplete?.()}>Завершить карточку режима</button>
    </div>
  ),
}));
vi.mock('../components/caseFlow/CaseFlowHost', () => ({
  CaseFlowHost: (p: { start: string; onClose: () => void }) => (
    <div data-testid="case-flow">
      <span data-testid="case-flow-start">{p.start}</span>
      <button onClick={p.onClose}>Закрыть разбор</button>
    </div>
  ),
}));
vi.mock('../components/HomeScreenOfferCard', () => ({ HomeScreenOfferCard: () => null }));
vi.mock('../components/JourneySheet', () => ({ JourneySheet: () => <div data-testid="journey-sheet" /> }));

// Упражнения, которые открывают задания (TaskExerciseHost): заглушка с
// «Назад» и «Сохранить», чтобы видеть, ЧТО открылось и закрылось ли задание.
const exStub = (id: string) => (p: { onBack?: () => void; onClose?: () => void; onComplete?: () => void }) => (
  <div data-testid={id}>
    <button onClick={p.onBack ?? p.onClose}>Назад</button>
    <button onClick={() => p.onComplete?.()}>Сохранить упражнение</button>
  </div>
);
vi.mock('../components/exercises/BeliefCheckEx', () => ({ BeliefCheckEx: exStub('belief-ex') }));
vi.mock('../components/exercises/LetterEx', () => ({ LetterEx: exStub('letter-ex') }));
vi.mock('../components/exercises/SafePlaceEx', () => ({ SafePlaceEx: exStub('safe-ex') }));
vi.mock('../components/SchemaFlashcard', () => ({ SchemaFlashcard: exStub('flashcard-ex') }));

vi.mock('../api', () => ({
  api: {
    getProfile: vi.fn(),
    getSchemaDiary: vi.fn(),
    getModeDiary: vi.fn(),
    getGratitudeDiary: vi.fn(),
    history: vi.fn(),
    getTasks: vi.fn(),
    getTaskHistory: vi.fn(),
    completeTask: vi.fn(),
    createTask: vi.fn(),
    trackEvent: vi.fn(),
    getJourney: vi.fn(),
    updateSettings: vi.fn().mockResolvedValue(undefined),
  },
  reportClientError: vi.fn(),
}));
import { api, reportClientError } from '../api';
import { plain } from '../test-support/plainText';
// Заголовок листа-героя склеен glue (EntitySheet): «на уме» держится неразрывным пробелом.
const QUICK_TITLE = (name: string) => plain(name) === 'Что на уме?';
const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const mockReport = reportClientError as unknown as ReturnType<typeof vi.fn>;

const NEEDS = [
  { id: 'attachment', emoji: '🤝', title: 'Привязанность', chartLabel: 'Привяз.' },
  { id: 'autonomy',   emoji: '🧭', title: 'Автономия',    chartLabel: 'Автон.' },
  { id: 'expression', emoji: '🎤', title: 'Выражение',    chartLabel: 'Выраж.' },
  { id: 'play',       emoji: '🎈', title: 'Радость',      chartLabel: 'Радость' },
  { id: 'limits',     emoji: '🚧', title: 'Самоконтроль',      chartLabel: 'Самоконтроль' },
];
const ALL_RATED = { attachment: 6, autonomy: 6, expression: 6, play: 6, limits: 6 };

function profile(name: string | null = null) {
  return {
    name, role: 'CLIENT' as const,
    ysq: { completedAt: null, activeSchemaIds: [] },
    notifications: { enabled: false, reminderEnabled: false, timezone: 'UTC', localHour: 9 },
    streak: 0,
    lastActivity: { needsTracker: null, schemaDiary: null, modeDiary: null, gratitudeDiary: null },
    mySchemaIds: [], myModeIds: [],
  };
}

function task(overrides: Partial<{ id: number; assignedBy: number | null; type: string; text: string; done: boolean | null }> = {}) {
  return {
    id: 1, userId: 1, assignedBy: null, type: 'custom', text: 'Задание',
    targetDays: null, needId: null, dueDate: null, done: null,
    completedAt: null, createdAt: '2026-08-01T00:00:00Z', doneToday: false,
    ...overrides,
  };
}

const onOpenTracker = vi.fn();

function renderSection(props: Partial<{ ratings: Record<string, number>; refreshKey: number }> = {}, form: 'ty' | 'vy' = 'ty') {
  return render(
    <AddressFormContext.Provider value={{ form, setForm: vi.fn() }}>
      <MemoryRouter>
        <TodaySection
          needs={NEEDS}
          ratings={props.ratings ?? {}}
          refreshKey={props.refreshKey}
          onOpenSchema={vi.fn()}
          onOpenTracker={onOpenTracker} onOpenTaskTracker={vi.fn()} onOpenChildhoodWheel={vi.fn()}
        />
      </MemoryRouter>
    </AddressFormContext.Provider>,
  );
}

const nowIso = () => new Date().toISOString();
// «N дней назад» — местным календарём, в полдень: сутки ≠ 24 ч на переходе часов.
const daysAgoIso = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(12, 0, 0, 0);
  return d.toISOString();
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  // Возвращающийся пользователь по умолчанию: «Зачем это всё» уже видел, лист не мешает.
  localStorage.setItem(WHY_SEEN_KEY, '1');
  mockApi.getProfile.mockResolvedValue(profile());
  mockApi.getSchemaDiary.mockResolvedValue([]);
  mockApi.getModeDiary.mockResolvedValue([]);
  mockApi.getGratitudeDiary.mockResolvedValue([]);
  mockApi.history.mockResolvedValue([]);
  // По умолчанию путь не загрузился: карточки нет, экран прежний.
  mockApi.getJourney.mockRejectedValue(new Error('no path'));
  mockApi.getTasks.mockResolvedValue([]);
  mockApi.getTaskHistory.mockResolvedValue([]);
  mockApi.completeTask.mockResolvedValue(undefined);
  mockApi.createTask.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
});

describe('TodaySection — пустой аккаунт: ничего выдуманного', () => {
  it('три плитки с честными подписями и больше ничего: ни ленты, ни своих целей, ни «Подышим»', async () => {
    mockApi.getTasks.mockResolvedValue([task({ id: 1, assignedBy: null, type: 'custom', text: 'Своя цель' })]);
    renderSection();
    expect(screen.getByRole('button', { name: /Трекер/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Что случилось/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Дневник/ })).toBeTruthy();
    await waitFor(() => expect(screen.getByText(/Отметка на сегодня, одна минута/)).toBeTruthy());
    expect(screen.queryByText('следующий шаг')).toBeNull();
    expect(screen.getByText('≈4 мин')).toBeTruthy();
    await waitFor(() => expect(document.querySelector('.pp-meta--skeleton')).toBeNull()); // дневники пришли: пустая подпись
    expect(screen.getAllByRole('button')).toHaveLength(5); // три плитки, «Зачем это?» и знак «Карты себя»
    expect(screen.queryByText(/Пока ничего/)).toBeNull();
    expect(screen.queryByText('Своя цель')).toBeNull();
    expect(screen.queryByText('Задание от терапевта')).toBeNull();
    expect(screen.queryByText(/Подышим/)).toBeNull();
    expect(screen.queryByText(/самопомощь, не замена терапии/)).toBeNull();
    expect(document.querySelector('.ct-home--task, .tk-card, .ds-h2.ct-h1')).toBeNull();
    expect(document.body.textContent).not.toMatch(/NaN|undefined/);
  });

  it('путь не загрузился — не выдаём давнего за новичка: нейтральная строка, видимая', async () => {
    renderSection();
    await waitFor(() => expect(document.querySelector('.pp-hero-text.is-pending')).toBeNull());
    expect(screen.getByText(/Отметка на сегодня, одна минута/)).toBeTruthy();
    expect(screen.queryByText(/За 3–5 дней/)).toBeNull();
  });

  it('самостоятельный клиент на шаге 2: полоска пути над трекером, метка на «Что случилось», тап открывает «Мой путь»', async () => {
    mockApi.getJourney.mockResolvedValue({ counts: { trackerDays: 3, cases: 0 }, items: [] });
    renderSection();
    const card = await screen.findByRole('button', { name: /Мой путь · шаг 2 из 5/ });
    expect(screen.getByRole('button', { name: /Что случилось/ }).textContent).toContain('следующий шаг');
    fireEvent.click(card);
    expect(await screen.findByRole('heading', { name: 'Мой путь' })).toBeTruthy();
    expect(mockApi.trackEvent).toHaveBeenCalledWith('home_tile', expect.objectContaining({ tile: 'path' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Лента записей' }));
    expect(await screen.findByTestId('journey-sheet')).toBeTruthy();
  });

  it('приветствие: с именем из профиля — «Привет, Анна», без имени — «Привет»', async () => {
    mockApi.getProfile.mockResolvedValue(profile('Анна Иванова'));
    renderSection();
    expect(await screen.findByRole('heading', { level: 1, name: 'Привет, Анна' })).toBeTruthy();
    cleanup();
    mockApi.getProfile.mockResolvedValue(profile(null));
    renderSection();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Привет');
  });

  it('пока дневники грузятся — плашка вместо подписи дневника, а не выдуманная подпись', () => {
    mockApi.getSchemaDiary.mockReturnValue(new Promise(() => {}));
    renderSection();
    expect(document.querySelector('.pp-meta--skeleton')).toBeTruthy();
  });
});

describe('TodaySection — плитка трекера по реальным оценкам', () => {
  it('2 из 5 — «Заполнено 2 из 5 · продолжить»', () => {
    renderSection({ ratings: { attachment: 4, play: 7 } });
    expect(screen.getByText('Заполнено 2 из 5 · продолжить')).toBeTruthy();
    expect(screen.getByText('Продолжить →')).toBeTruthy();
  });

  it('все пять — «Готово · индекс 6,0»', () => {
    renderSection({ ratings: ALL_RATED });
    expect(screen.getByText('Готово · индекс 6,0')).toBeTruthy();
    expect(screen.getByText('Посмотреть сегодня →')).toBeTruthy();
  });

  it('полоски картинки — по оценкам дня: оценённая встаёт своей высотой, остальные пустые', () => {
    const { container } = renderSection({ ratings: { attachment: 4 } });
    const strokes = container.querySelectorAll('.ct-main .ct-strokes > svg:last-child rect');
    expect(strokes).toHaveLength(5);
    const rated = container.querySelectorAll('.ct-main .ct-strokes > svg:last-child [data-rated="yes"]');
    expect([...rated].map((r) => r.getAttribute('data-value'))).toEqual(['4']);
  });

  it('клик по плитке открывает трекер и шлёт home_tile', () => {
    renderSection();
    fireEvent.click(screen.getByRole('button', { name: /Трекер/ }));
    expect(onOpenTracker).toHaveBeenCalledTimes(1);
    expect(mockApi.trackEvent).toHaveBeenCalledWith('home_tile', { tile: 'tracker' });
  });

});

describe('TodaySection — плитка дневника', () => {
  it('в дневнике режимов есть запись за сегодня — плитка «Что случилось» без счёта, только обещание', async () => {
    mockApi.getModeDiary.mockResolvedValue([{ id: 3, situation: 'запись', createdAt: nowIso() }]);
    renderSection();
    expect(await screen.findByText('Сегодня 1 запись')).toBeTruthy();
    expect(screen.getByText('≈4 мин')).toBeTruthy();
    expect(screen.queryByText(/Сегодня разобран/)).toBeNull();
  });

  it('плитка дневника открывает «Дневник одной страницей», а не список дневников', async () => {
    renderSection();
    fireEvent.click(screen.getByRole('button', { name: /Дневник/ }));
    expect(screen.getByRole('heading', { name: QUICK_TITLE })).toBeTruthy();
    expect(mockApi.trackEvent).toHaveBeenCalledWith('home_tile', { tile: 'diary' });
    fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }));
    await waitFor(() => expect(screen.queryByRole('heading', { name: QUICK_TITLE })).toBeNull());
  });

  it('сбой любого дневника не роняет экран и уходит в отчёт', async () => {
    mockApi.getSchemaDiary.mockRejectedValue(new Error('500'));
    renderSection();
    await waitFor(() => expect(mockReport).toHaveBeenCalled());
    expect(screen.getByRole('button', { name: /Дневник/ })).toBeTruthy();
  });

  it('refreshKey: смена ключа перечитывает дневники (сохранил → нашёл)', async () => {
    const view = renderSection({ refreshKey: 0 });
    await waitFor(() => expect(document.querySelector('.pp-meta--skeleton')).toBeNull()); // дневники пришли: пустая подпись
    mockApi.getSchemaDiary.mockResolvedValue([{ id: 1, trigger: 'новая запись', schemaIds: ['abandonment'], emotions: [], createdAt: nowIso() }]);
    view.rerender(
      <AddressFormContext.Provider value={{ form: 'ty', setForm: vi.fn() }}>
        <MemoryRouter>
          <TodaySection needs={NEEDS} ratings={{}} refreshKey={1} onOpenSchema={vi.fn()} onOpenTracker={onOpenTracker} onOpenTaskTracker={vi.fn()} onOpenChildhoodWheel={vi.fn()} />
        </MemoryRouter>
      </AddressFormContext.Provider>,
    );
    expect(await screen.findByText('Сегодня 1 запись')).toBeTruthy();
  });
});

describe('TodaySection — «Что случилось»', () => {
  it('плитка открывает поток; закрытие перечитывает дневники, плитка считает разбор за сегодня', async () => {
    mockApi.getModeDiary.mockResolvedValue([{ id: 1, situation: 'давний', createdAt: daysAgoIso(3) }]);
    renderSection();
    await screen.findByText('Последняя запись — 3 дн. назад');
    fireEvent.click(screen.getByRole('button', { name: /Что случилось/ }));
    expect((await screen.findByTestId('case-flow-start')).textContent).toBe('flow');
    expect(screen.getByText('≈4 мин')).toBeTruthy();
    expect(mockApi.trackEvent).toHaveBeenCalledWith('home_tile', { tile: 'case' });

    mockApi.getModeDiary.mockResolvedValue([
      { id: 1, situation: 'давний', createdAt: daysAgoIso(3) },
      { id: 2, situation: 'только что', createdAt: nowIso(), fromCase: true },
    ]);
    fireEvent.click(screen.getByText('Закрыть разбор'));
    await waitFor(() => expect(screen.queryByTestId('case-flow')).toBeNull());
    expect(await screen.findByText('Сегодня: 1 разбор')).toBeTruthy();
    // QA 2026-11, М1: разбор — не запись дневника; «Записи» относят его к «Случаям».
    expect(screen.getByText('Последняя запись — 3 дн. назад')).toBeTruthy();
    expect(screen.queryByText('Сегодня 1 запись')).toBeNull();
  });

  // QA 2026-11, М1: «Просто мысль» на главной была «Схема», в «Записях» — «Мысль».
});

describe('TodaySection — «Зачем это?» и первый вход', () => {
  // В jsdom у элементов нет размера — подсказка выкинула бы все шаги; даём плиткам рамку.
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      { top: 100, left: 16, width: 300, height: 120, right: 316, bottom: 220, x: 16, y: 100, toJSON: () => ({}) } as DOMRect);
  });
  afterEach(() => { vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockRestore(); });

  const tick = () => act(async () => { await Promise.resolve(); }); // запись истории успевает лечь до клика

  it('новичку подсказка открывается сама один раз; пройдена — флаг, событие и больше не появляется', async () => {
    localStorage.removeItem(WHY_SEEN_KEY);
    renderSection();
    expect(await screen.findByRole('dialog', { name: 'Трекер' })).toBeTruthy();
    expect(screen.getByText('Шаг 1 из 3')).toBeTruthy();
    expect(mockApi.trackEvent).toHaveBeenCalledWith('first_tour', { action: 'shown', step: 1, auto: true });
    await tick();
    fireEvent.click(screen.getByText('Дальше'));
    expect(screen.getByRole('dialog', { name: 'Что случилось' })).toBeTruthy();
    fireEvent.click(screen.getByText('Дальше'));
    fireEvent.click(screen.getByText('Начать'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(localStorage.getItem(WHY_SEEN_KEY)).toBe('1');
    expect(mockApi.trackEvent).toHaveBeenCalledWith('first_tour', { action: 'done', step: 3, auto: true });
    cleanup();
    renderSection();
    await waitFor(() => expect(document.querySelector('.pp-meta--skeleton')).toBeNull()); // дневники пришли: пустая подпись
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('Esc — пропуск на текущем шаге; лист «Зачем это всё» следом не всплывает', async () => {
    localStorage.removeItem(WHY_SEEN_KEY);
    renderSection();
    await screen.findByRole('dialog', { name: 'Трекер' });
    await tick();
    fireEvent.click(screen.getByText('Дальше'));
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(mockApi.trackEvent).toHaveBeenCalledWith('first_tour', { action: 'skip', step: 2, auto: true });
    expect(screen.queryByText('Три вещи, которые здесь можно делать')).toBeNull();
  });

  it('пока профиль не загрузился, подсказка не показывается (не мигает поверх скелетона)', () => {
    localStorage.removeItem(WHY_SEEN_KEY);
    mockApi.getProfile.mockReturnValue(new Promise(() => {}));
    renderSection();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('у кого уже есть оценки или записи, подсказка сама не открывается', async () => {
    localStorage.removeItem(WHY_SEEN_KEY);
    mockApi.getSchemaDiary.mockResolvedValue([{ id: 1, trigger: 'давно', schemaIds: ['abandonment'], emotions: [], createdAt: daysAgoIso(30) }]);
    renderSection();
    await screen.findByText(/Последняя запись/);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('«Зачем это?» запускает подсказку снова; «Подробнее» на последнем шаге открывает «Зачем это всё»', async () => {
    renderSection();
    fireEvent.click(screen.getByText('Зачем это?'));
    expect(await screen.findByRole('dialog', { name: 'Трекер' })).toBeTruthy();
    expect(mockApi.trackEvent).toHaveBeenCalledWith('home_tile', { tile: 'why' });
    expect(mockApi.trackEvent).toHaveBeenCalledWith('first_tour', { action: 'shown', step: 1, auto: false });
    await tick();
    fireEvent.click(screen.getByText('Дальше'));
    fireEvent.click(screen.getByText('Дальше'));
    fireEvent.click(screen.getByText('Подробнее'));
    expect(await screen.findByText('Три вещи, которые здесь можно делать')).toBeTruthy();
    expect(screen.getByText('Зачем это всё', { selector: '.ds-eyebrow' })).toBeTruthy();
  });
});

describe('TodaySection — знак «Карта себя» в шапке', () => {
  it('новая запись режимов — точка; тап открывает карту, считается и гасит точку', async () => {
    mockApi.getModeDiary.mockResolvedValue([{ id: 3, situation: 'запись', createdAt: nowIso() }]);
    renderSection();
    fireEvent.click(await screen.findByRole('button', { name: 'Карта себя: есть новое' }));
    expect(screen.getByTestId('case-flow-start').textContent).toBe('map');
    expect(mockApi.trackEvent).toHaveBeenCalledWith('home_tile', { tile: 'selfmap' });
    fireEvent.click(screen.getByText('Закрыть разбор'));
    expect(await screen.findByRole('button', { name: 'Карта себя' })).toBeTruthy();
  });
});
