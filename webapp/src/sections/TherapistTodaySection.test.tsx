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
    getTherapyClients: vi.fn(),
  },
  reportClientError: vi.fn(),
}));
import { api } from '../api';
const mockApi = api as unknown as { getTherapyClients: ReturnType<typeof vi.fn> };

/** Последняя оценка N дней назад по календарю клиента — так её отдаёт
 *  сервер (daysSinceActive); дата для показа — любая прошедшая. */
const activeDaysAgo = (n: number) => ({ lastActiveDate: '2026-08-01', daysSinceActive: n });

function client(overrides: Partial<{
  telegramId: number; urlCode: string; offline: boolean; name: string | null; clientAlias: string | null;
  streak: number; lastActiveDate: string | null; daysSinceActive: number | null;
  todayIndex: number | null; nextSession: string | null; meetingDays: number[];
}> = {}) {
  return {
    telegramId: 1, urlCode: 'aaaaaaab', name: 'Иван', clientAlias: null, streak: 0,
    lastActiveDate: null, todayIndex: null, recentIndexHistory: [],
    relationCreatedAt: '2026-01-01T00:00:00Z', therapyStartDate: null,
    nextSession: null, meetingDays: [], schemaIds: [],
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

const heroText = () => document.querySelector('.tt-head .pp-hero-text')?.textContent?.replace(/\u00a0/g, ' ');
const tileOf = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) });
const groupOf = (title: string) => screen.getByRole('heading', { name: title }).closest('section, .sg-group')!;

describe('TherapistTodaySection — пустой аккаунт (без хардкод-заглушек)', () => {
  it('на пустом списке клиентов — одна сцена кабинета и первое действие «Добавить клиента»', async () => {
    mockApi.getTherapyClients.mockResolvedValue([]);
    const onAddClient = vi.fn();
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} onAddClient={onAddClient} />);

    expect(await screen.findByText('Клиентов пока нет')).toBeTruthy();
    // Строки «N сессий сегодня» на пустом кабинете нет — не «0».
    expect(heroText()).toBeUndefined();
    expect(document.querySelectorAll('svg.scn')).toHaveLength(1);
    expect(document.querySelectorAll('.pp-empty')).toHaveLength(0);
    // Аудит 2026-11, U11: у нового терапевта пустой экран вёл в никуда.
    fireEvent.click(screen.getByRole('button', { name: 'Добавить клиента' }));
    expect(onAddClient).toHaveBeenCalledTimes(1);
  });

  it('пока грузится — силуэт экрана, а не «клиентов нет»', () => {
    mockApi.getTherapyClients.mockReturnValue(new Promise(() => {}));
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);
    expect(screen.getByRole('status', { name: 'Загружаются клиенты' })).toBeTruthy();
    expect(screen.queryByText('Клиентов пока нет')).toBeNull();
    expect(screen.queryByText('Сегодня сессий нет')).toBeNull();
  });

  // Аудит 2026-11, U11: catch глушил сбой, и при плохой связи терапевт видел
  // «Нет клиентов» и «Сегодня сессий нет» — неправду о своей практике.
  it('сбой сети — сообщение и «Повторить», а не «нет клиентов»; повтор загружает клиентов', async () => {
    mockApi.getTherapyClients
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce([client({ telegramId: 1, urlCode: 'aaaaaaab', name: 'Иван', todayIndex: 7 })]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    expect((await screen.findByRole('alert')).textContent!.replace(/\u00a0/g, ' ')).toMatch(/Клиенты не загрузились/);
    expect(screen.queryByText(/Клиентов пока нет|Нет клиентов/)).toBeNull();
    expect(screen.queryByText('Сегодня сессий нет')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByRole('button', { name: /^Иван/ })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('TherapistTodaySection — плитки клиентов', () => {
  it('клиенты — плитки с буквой, без индекса дня и полосок; «Остальные» — кого выше нет', async () => {
    mockApi.getTherapyClients.mockResolvedValue([
      client({ telegramId: 1, urlCode: 'aaaaaaab', name: 'Иван', todayIndex: 7.2 }),
      // Давность — по календарю клиента от сервера (daysSinceActive).
      client({ telegramId: 2, urlCode: 'aaaaaaac', name: 'Мария', ...activeDaysAgo(1) }),
    ]);
    render(<TherapistTodaySection displayName="Терапевт" onOpenClient={vi.fn()} />);

    await screen.findByRole('button', { name: /^Иван/ });
    expect(groupOf('Остальные клиенты').querySelectorAll('.tc-tile')).toHaveLength(2);
    expect(tileOf('Иван').querySelector('svg.tc-letter')).toBeTruthy();
    expect(screen.queryByText('7,2')).toBeNull();
    expect(screen.queryByText(/индекс дня/)).toBeNull();
    expect(document.querySelector('.ds-spark')).toBeNull();
    expect(heroText()).toBe('Сегодня сессий нет');
  });

  it('клиента без clientAlias/name подписывает «Без имени · код» — не пустой строкой', async () => {
    mockApi.getTherapyClients.mockResolvedValue([client({ telegramId: 555, urlCode: 'aaaaafff', name: null, clientAlias: null })]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    await waitFor(() => expect(screen.getAllByText('Без имени · aaaaafff').length).toBeGreaterThanOrEqual(1));
  });

  it('клик по плитке вызывает onOpenClient с его кодом', async () => {
    const onOpenClient = vi.fn();
    mockApi.getTherapyClients.mockResolvedValue([client({ telegramId: 42, urlCode: 'aaaaaaec', name: 'Пётр' })]);
    render(<TherapistTodaySection displayName={null} onOpenClient={onOpenClient} />);

    fireEvent.click(await screen.findByRole('button', { name: /^Пётр/ }));
    expect(onOpenClient).toHaveBeenCalledWith('aaaaaaec');
  });
});

describe('TherapistTodaySection — сессии сегодня', () => {
  it('сессия сегодня — крупная плитка «время + имя», ближайшая выделена; в шапке число сессий; ниже её нет', async () => {
    const today = localDateStr(new Date()); // встреча — стенные часы терапевта
    mockApi.getTherapyClients.mockResolvedValue([
      client({ telegramId: 1, urlCode: 'aaaaaaab', name: 'Клиент А', nextSession: `${today}T14:30`, todayIndex: 6 }),
    ]);
    const noon = new Date(); noon.setHours(12, 0, 0, 0); // «ближайшая» — только пока 14:30 впереди
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(noon);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    const tile = await screen.findByRole('button', { name: /^14:30/ });
    expect(tile.textContent).toContain('Клиент А');
    expect(tile.classList.contains('is-next')).toBe(true);
    expect(heroText()).toBe('1 сессия сегодня');
    expect(screen.queryByRole('heading', { name: 'Остальные клиенты' })).toBeNull();
    vi.useRealTimers();
  });

  it('прошедшая сессия подписана «прошла», будущая — нет и выделена как ближайшая', async () => {
    const today = localDateStr(new Date());
    mockApi.getTherapyClients.mockResolvedValue([
      client({ telegramId: 1, urlCode: 'aaaaaaab', name: 'Поздний', nextSession: `${today}T18:00`, todayIndex: 6 }),
      client({ telegramId: 2, urlCode: 'aaaaaaac', name: 'Ранний', nextSession: `${today}T09:00`, todayIndex: 6 }),
    ]);
    const at = (h: number) => { const d = new Date(); d.setHours(h, 0, 0, 0); return d; };
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(at(12));
      render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);
      expect((await screen.findByRole('button', { name: /^09:00/ })).textContent).toContain('прошла');
      expect(screen.getByRole('button', { name: /^18:00/ }).textContent).not.toContain('прошла');
      expect([...document.querySelectorAll('.tt-sess .is-next')]).toEqual([screen.getByRole('button', { name: /^18:00/ })]);
      expect(heroText()).toBe('2 сессии сегодня');
    } finally {
      vi.useRealTimers();
    }
  });

  it('nextSession в будущем НЕ показывает клиента в "Сессии сегодня", даже если meetingDays совпадает', async () => {
    const future = new Date(Date.now() + 5 * 86400000).toISOString();
    mockApi.getTherapyClients.mockResolvedValue([
      client({ telegramId: 1, urlCode: 'aaaaaaab', name: 'Клиент Б', nextSession: future, meetingDays: [0, 1, 2, 3, 4, 5, 6] }),
    ]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    await waitFor(() => expect(heroText()).toBe('Сегодня сессий нет'));
    expect(screen.queryByRole('region', { name: 'Сессии сегодня' })).toBeNull(); // пустой день — без поля
  });

  it('без явного nextSession, но с meetingDays на сегодня — клиент в "Сессии сегодня"', async () => {
    // День встреч — местный день терапевта, как в модели (встреча — момент).
    const todayDow = new Date().getDay();
    mockApi.getTherapyClients.mockResolvedValue([
      client({ telegramId: 1, urlCode: 'aaaaaaab', name: 'Клиент В', nextSession: null, meetingDays: [todayDow] }),
    ]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    await waitFor(() => expect(screen.getAllByText('Клиент В').length).toBeGreaterThanOrEqual(1));
    expect(screen.getByRole('region', { name: 'Сессии сегодня' })).toBeTruthy();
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
            client({ telegramId: 1, urlCode: 'aaaaaaab', name: 'Клиент А', nextSession: `${day(0)}T14:30` }),
            client({ telegramId: 2, urlCode: 'aaaaaaac', name: 'Клиент Б', nextSession: `${day(1)}T23:00` }),
          ]);
          const { unmount } = render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);
          await waitFor(() => expect(screen.getByText('14:30')).toBeTruthy());
          expect(screen.queryByText('23:00'), tz).toBeNull();
          expect(screen.queryByRole('region', { name: 'Сессии сегодня' }), tz).not.toBeNull();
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
        client({ telegramId: 1, urlCode: 'aaaaaaab', name: 'Сегодняшняя', nextSession: '2026-10-27T15:00' }),
        client({ telegramId: 2, urlCode: 'aaaaaaac', name: 'Вчерашняя', nextSession: '2026-10-26T23:00' }),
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
  it('клиент без активности 3+ дня — в «Требуют внимания» с «Не заходит N дней», в «Остальных» его нет', async () => {
    mockApi.getTherapyClients.mockResolvedValue([
      client({ telegramId: 9, urlCode: 'aaaaaaak', name: 'Забытый клиент', ...activeDaysAgo(4) }),
    ]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    await screen.findByRole('heading', { name: 'Требуют внимания' });
    expect(groupOf('Требуют внимания').textContent).toContain('Не заходит 4\u00a0дня');
    expect(screen.queryByRole('heading', { name: 'Остальные клиенты' })).toBeNull();
  });

  it('клиент без единой записи (lastActiveDate = null) тоже требует внимания', async () => {
    mockApi.getTherapyClients.mockResolvedValue([
      client({ telegramId: 10, urlCode: 'aaaaaaba', name: 'Новый клиент', lastActiveDate: null, todayIndex: null }),
    ]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    await screen.findByRole('heading', { name: 'Требуют внимания' });
    expect(screen.getByText('Отметок пока нет')).toBeTruthy();
  });

  it('активный сегодня клиент НЕ попадает в "Требуют внимания"', async () => {
    mockApi.getTherapyClients.mockResolvedValue([
      client({ telegramId: 11, urlCode: 'aaaaaabb', name: 'Активный', todayIndex: 5 }),
    ]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    await screen.findByRole('button', { name: /^Активный/ });
    expect(screen.queryByRole('heading', { name: 'Требуют внимания' })).toBeNull();
  });
});

// QA 2026-11: офлайн-клиент (отрицательный id, без аккаунта) активности не
// ведёт — daysSinceActive у него всегда null, и он вечно «требовал внимания».
// Встреча с ним — настоящая.
describe('TherapistTodaySection — клиенты без приложения', () => {
  const offline = (o: Parameters<typeof client>[0] = {}) =>
    client({ telegramId: -3, urlCode: 'nnnnnnnd', offline: true, name: 'Ольга офлайн', ...o });

  it('не требует внимания: плитка тёплой соломы в «Остальных», без слова «офлайн»', async () => {
    mockApi.getTherapyClients.mockResolvedValue([offline()]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    const tile = await screen.findByRole('button', { name: /^Ольга офлайн/ });
    expect(tile.style.getPropertyValue('--h')).toBe('85');
    expect(screen.queryByRole('heading', { name: 'Требуют внимания' })).toBeNull();
    expect(groupOf('Остальные клиенты').contains(tile)).toBe(true);
  });

  it('встреча с клиентом без приложения — в «Сессиях сегодня», без подписи «нет активности»', async () => {
    const todayDow = new Date().getDay(); // местный день терапевта, как в модели
    mockApi.getTherapyClients.mockResolvedValue([offline({ meetingDays: [todayDow] })]);
    render(<TherapistTodaySection displayName={null} onOpenClient={vi.fn()} />);

    await screen.findByText('Ольга офлайн');
    expect(heroText()).toBe('1 сессия сегодня');
    expect(screen.queryByText(/нет активности|нет данных/)).toBeNull();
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
