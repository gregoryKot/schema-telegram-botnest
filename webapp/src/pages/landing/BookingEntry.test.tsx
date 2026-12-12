// @vitest-environment jsdom
// BookingEntry (визитка): по умолчанию — простая форма «напишите мне», слоты
// не запрашиваются и не видны, пока посетитель сам не откроет расписание;
// из расписания «написать» ведёт в Telegram; к форме — явная ссылка при пустом расписании.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { BookingEntry } from './BookingEntry';

vi.mock('../../api', () => ({
  api: {
    submitBooking: vi.fn(),
    getSlots: vi.fn(),
    getBookingOptions: vi.fn(),
    bookSlot: vi.fn(),
    cancelBooking: vi.fn(),
  },
  reportClientError: vi.fn(),
}));
import { api } from '../../api';
const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

// Пояс посетителя мокается — иначе время слотов зависело бы от TZ раннера.
vi.mock('../../components/booking/useClientTimeZone', () => ({ useClientTimeZone: vi.fn() }));
import { useClientTimeZone } from '../../components/booking/useClientTimeZone';

import { setMetrikaSessionPossible } from '../../lib/metrikaGate';
setMetrikaSessionPossible(false);

const SLOTS = [
  { startsAt: '2026-09-10T09:00:00.000Z', endsAt: '2026-09-10T09:50:00.000Z', durationMin: 50 },
  { startsAt: '2026-09-10T12:00:00.000Z', endsAt: '2026-09-10T12:50:00.000Z', durationMin: 50 },
];

const goals = () =>
  ((window as unknown as { ym?: { a?: unknown[][] } }).ym?.a ?? [])
    .filter((c) => c[1] === 'reachGoal')
    .map((c) => c[2]);

beforeEach(() => {
  vi.clearAllMocks();
  mockApi.getSlots.mockResolvedValue(SLOTS);
  mockApi.getBookingOptions.mockResolvedValue([]);
  (useClientTimeZone as unknown as ReturnType<typeof vi.fn>).mockReturnValue(['Europe/Moscow', vi.fn()]);
  Element.prototype.scrollIntoView = vi.fn();
  // trackGoalOnce дедуплицирует через sessionStorage; Метрика грузится реально.
  sessionStorage.clear();
  delete (window as unknown as { __ym_loaded?: boolean }).__ym_loaded;
  delete (window as unknown as { ym?: unknown }).ym;
  document.querySelectorAll('script[src*="mc.yandex.ru"]').forEach((s) => s.remove());
});
afterEach(() => cleanup());

describe('BookingEntry — по умолчанию простая форма', () => {
  it('показывает форму «Написать →», прямые ссылки и не запрашивает слоты', () => {
    render(<BookingEntry />);
    expect(screen.getByRole('button', { name: /Написать/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: '@kotlarewski' })).toBeTruthy();
    expect(screen.queryByText('Выберите день')).toBeNull();
    expect(mockApi.getSlots).not.toHaveBeenCalled();
  });

});

describe('BookingEntry — расписание по ссылке', () => {
  it('«Открыть расписание» монтирует выбор слотов и шлёт booking_schedule_open', async () => {
    render(<BookingEntry />);
    fireEvent.click(screen.getByRole('button', { name: /Открыть расписание/ }));

    await screen.findByText('Выберите день');
    expect(mockApi.getSlots).toHaveBeenCalledTimes(1);
    expect(goals()).toContain('booking_schedule_open');
    expect(screen.queryByRole('button', { name: /^Написать →$/ })).toBeNull();
  });

  it('под слотами «Напишите мне в Telegram» ведёт в чат и шлёт booking_write_instead', async () => {
    render(<BookingEntry />);
    fireEvent.click(screen.getByRole('button', { name: /Открыть расписание/ }));
    await screen.findByText('Выберите день');

    const tg = screen.getByRole('link', { name: 'Напишите мне в Telegram' });
    expect(tg.getAttribute('href')).toBe('https://t.me/kotlarewski');
    fireEvent.click(tg);
    expect(goals()).toContain('booking_write_instead');
  });

  it('при пустом расписании — Telegram, а к форме ведёт только «Или оставить заявку»', async () => {
    mockApi.getSlots.mockResolvedValue([]);
    render(<BookingEntry />);
    fireEvent.click(screen.getByRole('button', { name: /Открыть расписание/ }));

    await screen.findByText(/Открытого времени сейчас нет/);
    expect(screen.getByRole('link', { name: 'Напишите мне в Telegram' }).getAttribute('href')).toBe('https://t.me/kotlarewski');
    fireEvent.click(screen.getByRole('button', { name: /Или оставить заявку/ }));

    expect(screen.getByLabelText('Где вам удобнее отвечать *')).toBeTruthy();
    expect(screen.queryByText(/Открытого времени сейчас нет/)).toBeNull();
  });

  it('расписание не загрузилось и после повтора — не «времени нет», а сбой и Telegram', async () => {
    mockApi.getSlots.mockRejectedValue(new Error('502'));
    render(<BookingEntry />);
    fireEvent.click(screen.getByRole('button', { name: /Открыть расписание/ }));

    await screen.findByText(/Расписание сейчас не загрузилось/, {}, { timeout: 3000 });
    expect(screen.queryByText(/Открытого времени сейчас нет/)).toBeNull();
    expect(mockApi.getSlots).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('link', { name: 'Напишите мне в Telegram' })).toBeTruthy();
  });
});
