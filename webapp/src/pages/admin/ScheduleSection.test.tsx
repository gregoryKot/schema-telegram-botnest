// @vitest-environment jsdom
// «Расписание»: недельные правила (переехало из BookingSection.test.tsx —
// ScheduleManager вынесен в ScheduleSection.tsx, правило №10 CLAUDE.md) +
// встроенный календарь недели. CalendarWeek рендерится ВСЕГДА, поэтому
// api.adminCalendar замокан в каждом тесте — иначе useAsyncData внутри
// упадёт на вызове .then() у undefined.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { ScheduleSection } from './ScheduleSection';
import type { AvailabilityRule } from '../../api';

vi.mock('../../api', () => ({
  api: {
    adminCreateRule: vi.fn(),
    adminToggleRule: vi.fn(),
    adminDeleteRule: vi.fn(),
    adminCalendar: vi.fn(),
    adminGetScheduleTimezone: vi.fn(),
    adminGetSlotStep: vi.fn(),
    adminSetSlotStep: vi.fn(),
    adminSetScheduleTimezone: vi.fn(),
    adminSetOverrides: vi.fn(),
  },
}));
import { api } from '../../api';
const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

function rule(overrides: Partial<AvailabilityRule> = {}): AvailabilityRule {
  return {
    id: 1, dayOfWeek: 1, startHour: 10, startMinute: 0, endHour: 19, endMinute: 0,
    sessionDuration: 50, bufferMin: 10, timezone: 'Europe/Moscow', isActive: true,
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockApi.adminGetScheduleTimezone.mockResolvedValue({ timezone: 'Europe/Moscow' });
  mockApi.adminGetSlotStep.mockResolvedValue({ stepMin: 60 });
  mockApi.adminCalendar.mockResolvedValue({
    timezone: 'Europe/Moscow', calendarConnected: false, calendarBlocking: false, calendarReadError: null, days: [],
  });
});

afterEach(() => cleanup());

describe('ScheduleSection — недельные правила', () => {
  it('без правил — подсказка добавить слоты, а не пустой список без объяснения', async () => {
    render(<ScheduleSection rules={[]} rulesFailed={false} onChange={() => {}} adminKey="k" />);
    await screen.findByText('Пока нет правил. Добавьте слоты ниже.');
  });

  it('сбой ≠ пусто: отказ загрузки правил показывает ошибку, а не «Пока нет правил»', async () => {
    render(<ScheduleSection rules={[]} rulesFailed onChange={() => {}} adminKey="wrong" />);
    expect(await screen.findByText(/Не удалось загрузить расписание/)).toBeTruthy();
    expect(screen.queryByText('Пока нет правил. Добавьте слоты ниже.')).toBeNull();
  });

  it('показывает существующее правило человеческим текстом', async () => {
    render(<ScheduleSection rules={[rule()]} rulesFailed={false} onChange={() => {}} adminKey="k" />);
    const time = await screen.findByText('10:00–19:00');
    expect(time.parentElement?.textContent).toBe('10:00–19:00 · 50 мин');
    expect(screen.queryByText(/\(\+10\)/)).toBeNull();
  });

  it('выключенное правило приглушено цветом, а не прозрачностью', async () => {
    render(<ScheduleSection rules={[rule({ isActive: false })]} rulesFailed={false} onChange={() => {}} adminKey="k" />);
    const row = (await screen.findByText('10:00–19:00')).closest('.adm-line') as HTMLElement;
    expect(row.classList.contains('is-off')).toBe(true);
    expect(row.style.opacity).toBe('');
  });

  it('добавление правила вызывает API с введёнными параметрами', async () => {
    mockApi.adminCreateRule.mockResolvedValue({ id: 2 });
    render(<ScheduleSection rules={[]} rulesFailed={false} onChange={() => {}} adminKey="k" />);
    await screen.findByText('Пока нет правил. Добавьте слоты ниже.');
    fireEvent.click(screen.getByRole('button', { name: 'Добавить' }));

    expect(mockApi.adminCreateRule).toHaveBeenCalledWith('k', {
      dayOfWeek: 1, startHour: 10, startMinute: 0, endHour: 19, endMinute: 0,
      sessionDuration: 50,
    });
  });

  it('выключенное правило показано полупрозрачным, кнопка предлагает включить', async () => {
    render(<ScheduleSection rules={[rule({ id: 1, dayOfWeek: 2, startHour: 9, endHour: 12, isActive: false })]} rulesFailed={false} onChange={() => {}} adminKey="k" />);
    await screen.findByRole('button', { name: 'Вкл' });
  });

  it('удаление правила вызывает adminDeleteRule', async () => {
    mockApi.adminDeleteRule.mockResolvedValue(undefined);
    render(<ScheduleSection rules={[rule({ id: 7, dayOfWeek: 3, startHour: 9, endHour: 12 })]} rulesFailed={false} onChange={() => {}} adminKey="k" />);
    await screen.findByLabelText('Удалить правило');
    fireEvent.click(screen.getByLabelText('Удалить правило'));
    expect(mockApi.adminDeleteRule).toHaveBeenCalledWith('k', 7);
  });
});

describe('ScheduleSection — календарь недели', () => {
  it('рендерит календарь недели внутри секции «Расписание»', async () => {
    mockApi.adminCalendar.mockResolvedValue({
      timezone: 'Europe/Moscow',
      calendarConnected: false,
      calendarBlocking: false,
      calendarReadError: null,
      days: [{ date: '2026-09-21', cells: [{ startsAt: '2026-09-21T07:00:00.000Z', durationMin: 50, state: 'free', busy: false, past: false }] }],
    });
    render(<ScheduleSection rules={[]} rulesFailed={false} onChange={() => {}} adminKey="k" />);
    expect(screen.getByText('Расписание')).toBeTruthy();
    expect(await screen.findByLabelText('10:00 — свободно')).toBeTruthy();
  });
});

describe('ScheduleSection — пояс расписания', () => {
  it('показывает текущий пояс и подпись «Время окон — по поясу»', async () => {
    render(<ScheduleSection rules={[]} rulesFailed={false} onChange={() => {}} adminKey="k" />);
    const select = await screen.findByLabelText('Пояс расписания') as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe('Europe/Moscow'));
    expect(screen.getAllByText(/Время окон — по поясу: Москва/).length).toBeGreaterThan(0);
  });

  it('смена пояса сохраняется, правила и календарь перечитываются', async () => {
    const onChange = vi.fn();
    mockApi.adminSetScheduleTimezone.mockResolvedValue({ timezone: 'Asia/Jerusalem', rules: [] });
    render(<ScheduleSection rules={[]} rulesFailed={false} onChange={onChange} adminKey="k" />);
    const select = await screen.findByLabelText('Пояс расписания') as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe('Europe/Moscow'));
    const calendarCalls = mockApi.adminCalendar.mock.calls.length;
    mockApi.adminGetScheduleTimezone.mockResolvedValue({ timezone: 'Asia/Jerusalem' });

    fireEvent.change(select, { target: { value: 'Asia/Jerusalem' } });

    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(mockApi.adminSetScheduleTimezone).toHaveBeenCalledWith('k', 'Asia/Jerusalem');
    await waitFor(() => expect(select.value).toBe('Asia/Jerusalem'));
    expect(mockApi.adminCalendar.mock.calls.length).toBeGreaterThan(calendarCalls);
  });

  it('сбой смены пояса виден, а не тонет молча', async () => {
    mockApi.adminSetScheduleTimezone.mockRejectedValue(new Error('Нет связи'));
    render(<ScheduleSection rules={[]} rulesFailed={false} onChange={() => {}} adminKey="k" />);
    const select = await screen.findByLabelText('Пояс расписания') as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe('Europe/Moscow'));
    fireEvent.change(select, { target: { value: 'Asia/Jerusalem' } });
    expect((await screen.findByRole('alert')).textContent).toBe('Нет связи');
  });
});
