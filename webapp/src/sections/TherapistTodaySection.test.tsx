// @vitest-environment jsdom
// Компонентные тесты TherapistTodaySection (кабинет терапевта, главный
// экран). Покрывает: пустое состояние (чистый аккаунт — CLAUDE.md
// «никаких хардкод-заглушек»), реальные данные из api.getTherapyClients,
// сортировку сессий сегодня, «требуют внимания» (3+ дня без активности),
// приветствие по времени суток, клики по клиентам.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { TherapistTodaySection } from './TherapistTodaySection';
import { localDateStr } from '../../../shared/src/utils/format';
import { forEachTimeZoneAsync, withTimeZone } from '../../../shared/src/utils/timeZone.test-helpers';

vi.mock('../api', () => ({
  api: {
    getTherapyClients: vi.fn(), getAllTherapyTasks: vi.fn(),
  },
  reportClientError: vi.fn(),
}));
import { api } from '../api';
const mockApi = api as unknown as { getTherapyClients: ReturnType<typeof vi.fn>; getAllTherapyTasks: ReturnType<typeof vi.fn> };

/** Последняя оценка N дней назад по календарю клиента — так её отдаёт
 *  сервер (daysSinceActive); дата для показа — любая прошедшая. */
const activeDaysAgo = (n: number) => ({ lastActiveDate: '2026-08-01', daysSinceActive: n });

function client(overrides: Partial<{
  telegramId: number; name: string | null; clientAlias: string | null;
  streak: number; lastActiveDate: string | null; daysSinceActive: number | null;
  todayIndex: number | null; nextSession: string | null; meetingDays: number[];
}> = {}) {
  return {
    telegramId: 1, name: 'Иван', clientAlias: null, streak: 0,
    lastActiveDate: null, todayIndex: null, recentIndexHistory: [],
    relationCreatedAt: '2026-01-01T00:00:00Z', therapyStartDate: null,
    nextSession: null, meetingDays: [], schemaIds: [],
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockApi.getAllTherapyTasks.mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
});

describe('TherapistTodaySection — пустой аккаунт (без хардкод-заглушек)', () => {
  it('на пустом списке клиентов показывает реальные пустые состояния и первое действие «Добавить клиента»', async () => {
    mockApi.getTherapyClients.mockResolvedValue([]);
    const onAddClient = vi.fn();
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} onAddClient={onAddClient} />);

    await waitFor(() => expect(screen.getByText('Сессий не запланировано')).toBeTruthy());
    expect(screen.getByText('Клиентов пока нет')).toBeTruthy();
    // Пустые состояния — общий ds-empty (#906), не курсив в пунктирной рамке.
    expect(screen.getByText('Сессий не запланировано').classList.contains('ds-empty')).toBe(true);
    // Блок сводной статистики скрыт вовсе на пустом списке — не «0/0».
    expect(document.querySelector('.tt-counts')).toBeNull();
    // b29: одно состояние — одна сцена кабинета; пустые подсписки без своих картинок (было три чашки).
    expect(document.querySelectorAll('svg.scn')).toHaveLength(1);
    expect(document.querySelectorAll('.pp-empty')).toHaveLength(0);
    // Аудит 2026-11, U11: у нового терапевта пустой экран вёл в никуда.
    fireEvent.click(screen.getByRole('button', { name: 'Добавить клиента' }));
    expect(onAddClient).toHaveBeenCalledTimes(1);
  });

  it('пока грузится — силуэт счётчиков, а не «клиентов нет»', () => {
    mockApi.getTherapyClients.mockReturnValue(new Promise(() => {}));
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);
    expect(screen.getByRole('status', { name: 'Загружаются клиенты' })).toBeTruthy();
    expect(screen.queryByText('Клиентов пока нет')).toBeNull();
    expect(screen.queryByText('Сессий не запланировано')).toBeNull();
  });

  // Аудит 2026-11, U11: catch глушил сбой, и при плохой связи терапевт видел
  // «Нет клиентов» и «Сессий не запланировано» — неправду о своей практике.
  it('сбой сети — сообщение и «Повторить», а не «нет клиентов»; повтор загружает клиентов', async () => {
    mockApi.getTherapyClients
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce([client({ telegramId: 1, name: 'Иван', todayIndex: 7 })]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    expect((await screen.findByRole('alert')).textContent!.replace(/\u00a0/g, ' ')).toMatch(/Клиенты не загрузились/);
    expect(screen.queryByText(/Клиентов пока нет|Нет клиентов/)).toBeNull();
    expect(screen.queryByText('Сессий не запланировано')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    await waitFor(() => expect(document.querySelector('.tt-counts')).not.toBeNull());
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('TherapistTodaySection — реальные данные клиентов', () => {
  it('показывает клиентов из api, точку "заполнил" для тех, у кого есть todayIndex сегодня', async () => {
    mockApi.getTherapyClients.mockResolvedValue([
      client({ telegramId: 1, name: 'Иван', todayIndex: 7.2 }),
      // Давность — по календарю клиента от сервера (daysSinceActive), а не
      // пересчёт от «сейчас»: так тест не стареет и не зависит от зоны.
      client({ telegramId: 2, name: 'Мария', todayIndex: null, ...activeDaysAgo(1) }),
    ]);
    render(<TherapistTodaySection displayName="Терапевт" onOpenClient={vi.fn()} />);

    await waitFor(() => expect(screen.getAllByText('Иван').length).toBeGreaterThanOrEqual(1));
    expect(screen.getByText('Мария')).toBeTruthy();
    expect(screen.getByText('7,2')).toBeTruthy();
    expect(screen.getByText('активность сегодня')).toBeTruthy();
    expect(screen.getByText('активность вчера')).toBeTruthy();
    // Счётчики — одна строка под заголовком, без знаков и плиток; «Активность» — строки между линиями, без листа.
    const counts = document.querySelector('.tt-counts') as HTMLElement;
    expect(counts.textContent!.replace(/\u00a0/g, ' ')).toBe('Отметились сегодня: 1 из 2');
    expect(counts.querySelector('svg')).toBeNull();
    const rows = screen.getByText('Активность клиентов').parentElement!.querySelector('.tt-rows')!;
    expect(rows.getAttribute('style')).toBeNull();
    expect(rows.querySelectorAll('.tt-act')).toHaveLength(2);
  });

  it('клиента без clientAlias/name подписывает «Без имени · id» — не пустой строкой', async () => {
    mockApi.getTherapyClients.mockResolvedValue([client({ telegramId: 555, name: null, clientAlias: null })]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    await waitFor(() => expect(screen.getAllByText('Без имени · 555').length).toBeGreaterThanOrEqual(1));
  });

  // QA 2026-11: имя в сетке строки — в колонке .tt-who (min-width: 0,
  // therapist-today.css), иначе одна строка с многоточием распирает трек.
  it('имя в строках «Сессии» и «Активность» лежит в колонке .tt-who', async () => {
    const today = localDateStr(new Date());
    mockApi.getTherapyClients.mockResolvedValue([client({ telegramId: 7, name: 'Вера', nextSession: `${today}T14:30` })]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    await waitFor(() => expect(screen.getAllByText('Вера').length).toBeGreaterThanOrEqual(2));
    const names = [...document.querySelectorAll('.tt-session .tt-name, .tt-act .tt-name')];
    expect(names).toHaveLength(2);
    for (const n of names) expect(n.closest('.tt-who')).not.toBeNull();
  });

  it('клик по клиенту вызывает onOpenClient с его telegramId', async () => {
    const onOpenClient = vi.fn();
    mockApi.getTherapyClients.mockResolvedValue([client({ telegramId: 42, name: 'Пётр' })]);
    render(<TherapistTodaySection displayName={null} onOpenClient={onOpenClient} />);

    await waitFor(() => expect(screen.getAllByText('Пётр').length).toBeGreaterThanOrEqual(1));
    const [row] = screen.getAllByText('Пётр');
    fireEvent.click(row);
    expect(onOpenClient).toHaveBeenCalledWith(42);
  });
});

describe('TherapistTodaySection — сессии сегодня', () => {
  it('у сессии — строка заданий клиента; у клиента без заданий её нет', async () => {
    const today = localDateStr(new Date());
    const task = (id: number, done: boolean | null) => ({
      id, userId: 1, assignedBy: 9, type: 'note', text: 'т', targetDays: null, needId: null, dueDate: null,
      done, completedAt: done ? new Date().toISOString() : null, createdAt: '2026-07-01',
    });
    mockApi.getTherapyClients.mockResolvedValue([
      client({ telegramId: 1, name: 'Клиент А', nextSession: `${today}T14:30` }),
      client({ telegramId: 2, name: 'Клиент Б', nextSession: `${today}T16:00` }),
    ]);
    mockApi.getAllTherapyTasks.mockResolvedValue([{ clientId: 1, clientName: 'Клиент А', tasks: [task(1, null), task(2, true)] }]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    await screen.findByText('задания: 1 выполнено · 1 ждёт');
    expect(screen.getAllByText(/задания:/)).toHaveLength(1);
  });

  it('сессия с nextSession = сегодня показывается во "Сессии сегодня" с временем', async () => {
    const today = localDateStr(new Date()); // встреча — стенные часы терапевта
    mockApi.getTherapyClients.mockResolvedValue([
      client({ telegramId: 1, name: 'Клиент А', nextSession: `${today}T14:30` }),
    ]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    await waitFor(() => expect(screen.getAllByText('Клиент А').length).toBeGreaterThanOrEqual(1));
    expect(screen.getByText('14:30')).toBeTruthy();
    // Один лист неба со знаком Talk; строки лежат на бумаге без своих коробок и знаков.
    const sheet = document.querySelector('.tt-sessions') as HTMLElement;
    expect(sheet.style.getPropertyValue('--h')).toBe('240');
    expect(sheet.querySelectorAll('svg')).toHaveLength(1);
    expect(sheet.querySelector('.tt-session svg')).toBeNull();
  });

  it('одна залитая кнопка ведёт в карточку ближайшей ещё не прошедшей сессии', async () => {
    const today = localDateStr(new Date());
    const onOpen = vi.fn();
    mockApi.getTherapyClients.mockResolvedValue([
      client({ telegramId: 1, name: 'Поздний', nextSession: `${today}T18:00` }),
      client({ telegramId: 2, name: 'Ранний', nextSession: `${today}T09:00` }),
    ]);
    const at = (h: number) => { const d = new Date(); d.setHours(h, 0, 0, 0); return d; };
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(at(8));
      const first = render(<TherapistTodaySection displayName={null} onOpenClient={onOpen} />);
      fireEvent.click(await screen.findByRole('button', { name: 'Открыть карточку: Ранний' }));
      expect(onOpen).toHaveBeenCalledWith(2);
      expect(document.querySelectorAll('.tt-open')).toHaveLength(1);
      first.unmount();

      vi.setSystemTime(at(12));
      render(<TherapistTodaySection displayName={null} onOpenClient={onOpen} />);
      fireEvent.click(await screen.findByRole('button', { name: 'Открыть карточку: Поздний' }));
      expect(onOpen).toHaveBeenLastCalledWith(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('nextSession в будущем НЕ показывает клиента в "Сессии сегодня", даже если meetingDays совпадает', async () => {
    const future = new Date(Date.now() + 5 * 86400000).toISOString();
    mockApi.getTherapyClients.mockResolvedValue([
      client({ telegramId: 1, name: 'Клиент Б', nextSession: future, meetingDays: [0, 1, 2, 3, 4, 5, 6] }),
    ]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    await waitFor(() => expect(screen.getByText('Сессий не запланировано')).toBeTruthy());
  });

  it('без явного nextSession, но с meetingDays на сегодня — клиент в "Сессии сегодня"', async () => {
    // День встреч — местный день терапевта, как в модели (встреча — момент).
    const todayDow = new Date().getDay();
    mockApi.getTherapyClients.mockResolvedValue([
      client({ telegramId: 1, name: 'Клиент В', nextSession: null, meetingDays: [todayDow] }),
    ]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    await waitFor(() => expect(screen.getAllByText('Клиент В').length).toBeGreaterThanOrEqual(1));
    expect(screen.queryByText('Сессий не запланировано')).toBeNull();
  });

  // РЕГРЕССИЯ (TZ-класс): встреча — стенные часы терапевта (datetime-local без
  // зоны), «сегодня» — его местный день. До 2026-11 модель сверяла день с UTC,
  // и в МСК с 00:00 до 03:00 «Сессии сегодня» показывали вчерашние встречи.
  // Моменты — там, где зоны заведомо расходятся с UTC; каждая зона — свой
  // рендер с загрузкой (forEachTimeZoneAsync держит зону через await).
  it('встреча на местное «сегодня» — в "Сессии сегодня" в любой зоне, вчерашняя — нет', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      for (const moment of ['2026-09-18T23:30:00Z', '2026-09-19T00:30:00Z']) {
        await forEachTimeZoneAsync(async (tz) => {
          vi.setSystemTime(new Date(moment));
          const day = (back: number) => localDateStr(new Date(Date.now() - back * 86_400_000));
          mockApi.getTherapyClients.mockResolvedValue([
            client({ telegramId: 1, name: 'Клиент А', nextSession: `${day(0)}T14:30` }),
            client({ telegramId: 2, name: 'Клиент Б', nextSession: `${day(1)}T23:00` }),
          ]);
          const { unmount } = render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);
          await waitFor(() => expect(screen.getByText('14:30')).toBeTruthy());
          expect(screen.queryByText('23:00'), tz).toBeNull();
          expect(screen.queryByText('Сессий не запланировано'), tz).toBeNull();
          unmount();
        });
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('00:10 по Москве: встреча 27-го в 15:00 — сегодня, вчерашняя 23:00 — нет', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-26T21:10:00Z'));
    const prevTz = process.env.TZ;
    process.env.TZ = 'Europe/Moscow';
    try {
      mockApi.getTherapyClients.mockResolvedValue([
        client({ telegramId: 1, name: 'Сегодняшняя', nextSession: '2026-10-27T15:00' }),
        client({ telegramId: 2, name: 'Вчерашняя', nextSession: '2026-10-26T23:00' }),
      ]);
      render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);
      await waitFor(() => expect(screen.getByText('15:00')).toBeTruthy());
      expect(screen.queryByText('23:00')).toBeNull();
      expect(screen.getByText('вторник, 27 октября')).toBeTruthy();
    } finally {
      if (prevTz === undefined) delete process.env.TZ;
      else process.env.TZ = prevTz;
      vi.useRealTimers();
    }
  });
});

describe('TherapistTodaySection — требуют внимания', () => {
  it('клиент без активности 3+ дня и без todayIndex попадает в "Требуют внимания"', async () => {
    mockApi.getTherapyClients.mockResolvedValue([
      client({ telegramId: 9, name: 'Забытый клиент', ...activeDaysAgo(4), todayIndex: null }),
    ]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    await screen.findByRole('heading', { name: 'Требуют внимания' });
    // Имя встречается и в общем списке активности, и в разделе "Требуют внимания".
    expect(screen.getAllByText('Забытый клиент').length).toBeGreaterThanOrEqual(1);
  });

  it('клиент без единой записи (lastActiveDate = null) тоже требует внимания', async () => {
    mockApi.getTherapyClients.mockResolvedValue([
      client({ telegramId: 10, name: 'Новый клиент', lastActiveDate: null, todayIndex: null }),
    ]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    await screen.findByRole('heading', { name: 'Требуют внимания' });
    expect(screen.getAllByText('нет активности').length).toBeGreaterThanOrEqual(1);
  });

  // QA 2026-11: после недели тишины «Требуют внимания» писало «нет активности
  // 12 дн.», а список клиентов — «активность 1 авг». Подпись одна на кабинет.
  it('неделя без активности — та же подпись с датой, что и в списке клиентов', async () => {
    mockApi.getTherapyClients.mockResolvedValue([
      client({ telegramId: 12, name: 'Давний клиент', ...activeDaysAgo(12) }),
    ]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    await screen.findByRole('heading', { name: 'Требуют внимания' });
    // «Активность клиентов» и «Требуют внимания» — одна и та же строка.
    expect(screen.getAllByText(/^активность 1 авг( 2026)?$/)).toHaveLength(2);
    expect(screen.queryByText(/нет активности/)).toBeNull();
  });

  it('активный сегодня клиент НЕ попадает в "Требуют внимания"', async () => {
    mockApi.getTherapyClients.mockResolvedValue([
      client({ telegramId: 11, name: 'Активный', todayIndex: 5 }),
    ]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    await waitFor(() => expect(screen.getAllByText('Активный').length).toBeGreaterThanOrEqual(1));
    expect(screen.queryByRole('heading', { name: 'Требуют внимания' })).toBeNull();
  });
});

// QA 2026-11: офлайн-клиент (отрицательный id, без аккаунта) активности не
// ведёт — daysSinceActive у него всегда null, и он вечно «требовал внимания»,
// а в «Активны сегодня N / M» раздувал знаменатель. Встреча с ним — настоящая.
describe('TherapistTodaySection — офлайн-клиенты', () => {
  const offline = (o: Parameters<typeof client>[0] = {}) =>
    client({ telegramId: -3, name: 'Ольга офлайн', ...o });

  it('не требует внимания и не входит в «Активны» и список активности', async () => {
    mockApi.getTherapyClients.mockResolvedValue([
      client({ telegramId: 1, name: 'Иван', todayIndex: 7 }),
      offline(),
    ]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    await screen.findByText('Иван');
    expect(screen.queryByRole('heading', { name: 'Требуют внимания' })).toBeNull();
    const counts = document.querySelector('.tt-counts')!.textContent!;
    expect(counts).toContain('Отметились сегодня: 1 из 1');
    expect(counts).not.toMatch(/внимани/);
    expect(screen.queryByText('Ольга офлайн')).toBeNull();
  });

  it('встреча с офлайн-клиентом — в «Сессиях сегодня», без подписи «нет активности»', async () => {
    const todayDow = new Date().getDay(); // местный день терапевта, как в модели
    mockApi.getTherapyClients.mockResolvedValue([offline({ meetingDays: [todayDow] })]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    await screen.findByText('Ольга офлайн');
    expect(document.querySelector('.tt-counts')!.textContent).toMatch(/^1 сессия сегодня/);
    expect(screen.queryByText(/нет активности|нет данных/)).toBeNull();
  });

  it('только офлайн-клиенты — список активности объясняет, почему он пуст', async () => {
    mockApi.getTherapyClients.mockResolvedValue([offline()]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    // U11: клиент сайта к боту не подключён — подпись по факту, «к приложению».
    const note = await screen.findByText('Активность видна у клиентов, подключённых к приложению');
    expect(note.classList.contains('ds-empty')).toBe(true);
    expect(screen.queryByText('Клиентов пока нет')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Требуют внимания' })).toBeNull();
  });
});

// QA 2026-10-26: в 00:05 кабинет терапевта говорил «Доброе утро» (h < 12),
// а клиентский «Сегодня» того же человека в ту же минуту — «Доброй ночи».
// Теперь оба экрана берут одну функцию (today/helpers.homeGreeting): с #872
// приветствие без времени суток — ошибиться часом ему не в чем.
describe('TherapistTodaySection — приветствие и дата, как у клиентского «Сегодня»', () => {
  afterEach(() => vi.useRealTimers());

  for (const local of ['2026-10-27T00:05:00', '2026-10-27T05:00:00', '2026-10-27T12:00:00', '2026-10-27T23:00:00']) {
    it(`${local.slice(11, 16)} — «Привет, Анна», без времени суток`, async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(local)); // без Z — местное время процесса
      mockApi.getTherapyClients.mockResolvedValue([]);
      render(<TherapistTodaySection displayName="Анна" onOpenClient={vi.fn()} />);
      await waitFor(() => expect(mockApi.getTherapyClients).toHaveBeenCalled());
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Привет, Анна');
    });
  }

  it('00:05 по Москве при 21:05 UTC — дата местного дня, а не дня UTC', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-26T21:05:00Z'));
    mockApi.getTherapyClients.mockResolvedValue([]);
    await withTimeZone('Europe/Moscow', async () => {
      render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Привет');
      expect(screen.getByText('вторник, 27 октября')).toBeTruthy();
      await waitFor(() => expect(mockApi.getTherapyClients).toHaveBeenCalled());
    });
  });
});

describe('TherapistTodaySection — приветствие', () => {
  it('с displayName показывает приветствие с именем, без — только приветствие', async () => {
    mockApi.getTherapyClients.mockResolvedValue([]);
    render(<TherapistTodaySection displayName="Анна" onOpenClient={vi.fn()} />);

    await waitFor(() => expect(mockApi.getTherapyClients).toHaveBeenCalled());
    expect(screen.getByText(/Анна/)).toBeTruthy();
  });
});
