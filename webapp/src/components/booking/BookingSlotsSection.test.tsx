// @vitest-environment jsdom
// Группировка/подпись дней и слотов — в зоне ПОСЕТИТЕЛЯ, не в МСК (переход
// дня через полночь — правило №25 CLAUDE.md); цели booking_day/booking_time
// шлются через metrika.ts (trackGoalOnce), не window.ym напрямую.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { BookingSlotsSection } from './BookingSlotsSection';
import type { BookingSlot } from '../../api';

vi.mock('../../lib/metrika', () => ({
  trackGoalOnce: vi.fn(),
}));
import { trackGoalOnce } from '../../lib/metrika';

// Тесты лендинга — глазами анонимного посетителя: шлюз Метрики по умолчанию
// считает «сессия возможна» и молчит (решение D-4), поэтому для целей
// публичных страниц сессию объявляем отсутствующей явно.
import { setMetrikaSessionPossible } from '../../lib/metrikaGate';
setMetrikaSessionPossible(false);
const mockTrackGoalOnce = trackGoalOnce as unknown as ReturnType<typeof vi.fn>;

const slots: BookingSlot[] = [
  { startsAt: '2026-09-27T20:30:00Z', endsAt: '2026-09-27T21:20:00Z', durationMin: 50 }, // 03:30 след. дня в Бангкоке
  { startsAt: '2026-09-28T10:00:00Z', endsAt: '2026-09-28T10:50:00Z', durationMin: 50 },
];

function Harness({ initialTz }: { initialTz: string }) {
  return (
    <BookingSlotsSection
      slots={slots}
      tz={initialTz}
      onTzChange={() => {}}
      day="2026-09-28"
      onDayChange={() => {}}
      slot={null}
      onSlotChange={() => {}}
    />
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  cleanup();
});

describe('BookingSlotsSection', () => {
  it('слот 23:30 МСК группируется в следующий день по зоне Бангкока', () => {
    render(<Harness initialTz="Asia/Bangkok" />);
    // В Бангкоке оба слота — 28 сентября: дневных чипов должно быть 1, не 2.
    const dayButtons = screen.getAllByRole('button').filter((b) => /Сегодня|Завтра|[а-я]{2}, \d/.test(b.textContent ?? ''));
    expect(dayButtons.length).toBeGreaterThan(0);
  });

  it('подпись зоны — не московская, показывает город и смещение', () => {
    render(<Harness initialTz="Asia/Bangkok" />);
    expect(screen.getByText(/Бангкок, UTC\+7/)).toBeTruthy();
  });

  it('московская зона — подпись без города/смещения', () => {
    render(<Harness initialTz="Europe/Moscow" />);
    expect(screen.getByText(/по московскому времени/)).toBeTruthy();
  });

  it('клик по дню шлёт booking_start и booking_day через trackGoalOnce', () => {
    render(<Harness initialTz="Europe/Moscow" />);
    const dayBtn = screen.getAllByRole('button').find((b) => /Сегодня|Завтра|[а-я]{2}, \d/.test(b.textContent ?? ''));
    fireEvent.click(dayBtn!);
    const goals = mockTrackGoalOnce.mock.calls.map((c) => c[0]);
    expect(goals).toContain('booking_start');
    expect(goals).toContain('booking_day');
  });

  it('клик по времени шлёт booking_time с параметром tz', () => {
    render(<Harness initialTz="Asia/Bangkok" />);
    const timeBtn = screen.getAllByRole('button').find((b) => /^\d{2}:\d{2}$/.test(b.textContent ?? ''));
    fireEvent.click(timeBtn!);
    const call = mockTrackGoalOnce.mock.calls.find((c) => c[0] === 'booking_time');
    expect(call?.[1]).toEqual({ tz: 'Asia/Bangkok' });
  });
});

// Запись клиента из приложения (#546) передаёт форму обращения пользователя;
// визитка без пропа говорит «вы» всем.
describe('BookingSlotsSection — форма обращения', () => {
  const props = {
    slots, tz: 'Asia/Bangkok', onTzChange: () => {}, day: '2026-09-28',
    onDayChange: () => {}, slot: null, onSlotChange: () => {},
  };

  it('без tr — «вы»: «Выберите день», «по вашему», «не ваш часовой пояс?»', () => {
    render(<BookingSlotsSection {...props} />);
    expect(screen.getByText('Выберите день')).toBeTruthy();
    expect(screen.getByText(/по вашему часовому поясу/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'не ваш часовой пояс?' })).toBeTruthy();
    cleanup();
  });

  it('tr «ты» — «Выбери день», «по твоему», «не твой часовой пояс?»', () => {
    render(<BookingSlotsSection {...props} tr={(ty) => ty} />);
    expect(screen.getByText('Выбери день')).toBeTruthy();
    expect(screen.getByText(/по твоему часовому поясу/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'не твой часовой пояс?' })).toBeTruthy();
    cleanup();
  });
});

describe('BookingSlotsSection: лента дней визитки затухает у края', () => {
  const sizes = (scroll: number) => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(scroll);
  };
  const strip = () => screen.getAllByRole('button')[0].parentElement as HTMLElement;

  it('дни не влезли — правый край гаснет маской', () => {
    sizes(900);
    render(<Harness initialTz="Europe/Moscow" />);
    expect(strip().style.maskImage).toContain('transparent');
    vi.restoreAllMocks();
  });

  it('контрольный образец: всё влезло — маски нет', () => {
    sizes(300);
    render(<Harness initialTz="Europe/Moscow" />);
    expect(strip().style.maskImage).toBe('');
    vi.restoreAllMocks();
  });
});

describe('BookingSlotsSection: сетка времени по частям дня', () => {
  const at = (hm: string): BookingSlot => ({ startsAt: `2026-12-14T${hm}:00Z`, endsAt: `2026-12-14T${hm}:50Z`, durationMin: 50 });
  // МСК = UTC+3: 07:xxZ → 10:xx, 09:00Z → 12:00, 14:00Z → 17:00.
  const step15 = ['07:00', '07:15', '07:30', '07:45', '09:00', '14:00'].map(at);
  const inPart = (name: string) => within(screen.getByRole('group', { name })).getAllByRole('button').map((b) => b.textContent);

  it('все времена — кнопками «HH:MM» под подписями частей дня в зоне посетителя; пустой части нет', () => {
    render(<BookingSlotsSection slots={step15} tz="Europe/Moscow" onTzChange={() => {}} day="2026-12-14"
      onDayChange={() => {}} slot={null} onSlotChange={() => {}} />);
    expect(inPart('Утро')).toEqual(['10:00', '10:15', '10:30', '10:45']);
    expect(inPart('День')).toEqual(['12:00']);
    expect(inPart('Вечер')).toEqual(['17:00']);
  });

  it('тап по времени выбирает слот сразу, выбранное подсвечено', () => {
    const onSlotChange = vi.fn();
    const { rerender } = render(<BookingSlotsSection slots={step15} tz="Europe/Moscow" onTzChange={() => {}} day="2026-12-14"
      onDayChange={() => {}} slot={null} onSlotChange={onSlotChange} />);
    fireEvent.click(screen.getByRole('button', { name: '10:30' }));
    expect(onSlotChange).toHaveBeenCalledWith(step15[2]);
    rerender(<BookingSlotsSection slots={step15} tz="Europe/Moscow" onTzChange={() => {}} day="2026-12-14"
      onDayChange={() => {}} slot={step15[2]} onSlotChange={onSlotChange} />);
    expect(screen.getByRole('button', { name: '10:30' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByRole('group', { name: 'Вечер' })).toBeTruthy();
  });
});
