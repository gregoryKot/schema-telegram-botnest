// @vitest-environment jsdom
// Блок «Расписание»: загрузка, сохранение, ошибка сервера (400), пауза.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { HealthyAdultSchedule } from './HealthyAdultSchedule';
import { formatNextPost } from './scheduleFormat';

vi.mock('../../api', () => ({
  api: { adminGetSchedule: vi.fn(), adminPutSchedule: vi.fn() },
}));
import { api } from '../../api';
const m = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

const view = {
  paused: false, exact: false, days: [1, 2, 3, 4, 5, 6, 7], times: ['09:00', '18:00'],
  nextPostAt: '2026-07-21T06:00:00.000Z', // вт 09:00 МСК
};

beforeEach(() => { vi.clearAllMocks(); m.adminGetSchedule.mockResolvedValue(view); });
afterEach(() => cleanup());

describe('formatNextPost', () => {
  it('момент UTC → день и время по МСК', () => {
    expect(formatNextPost('2026-07-21T06:00:00.000Z')).toBe('вт, 09:00 МСК');
    expect(formatNextPost('2026-07-19T21:30:00.000Z')).toBe('пн, 00:30 МСК');
  });
});

describe('HealthyAdultSchedule', () => {
  it('показывает скелетон, затем настройки и «Следующий пост»', async () => {
    const { container } = render(<HealthyAdultSchedule adminKey="k" />);
    expect(container.querySelector('input')).toBeNull();
    expect(await screen.findByText('Следующий пост: вт, 09:00 МСК')).toBeTruthy();
    expect((screen.getByLabelText('Время 1') as HTMLInputElement).value).toBe('09:00');
  });

  it('сохраняет правки: день снят, время добавлено, «ровно»', async () => {
    m.adminPutSchedule.mockImplementation(async (_k: string, b: object) => ({ ...view, ...b }));
    render(<HealthyAdultSchedule adminKey="k" />);
    await screen.findByText(/Следующий пост/);
    fireEvent.click(screen.getByRole('button', { name: 'вс' }));
    fireEvent.click(screen.getByRole('button', { name: 'Добавить время' }));
    fireEvent.click(screen.getByText('Ровно в указанное время')); // нажимается вся строка, не только галочка
    expect(screen.getByRole('switch', { name: 'Ровно в указанное время' }).getAttribute('aria-checked')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(m.adminPutSchedule).toHaveBeenCalled());
    expect(m.adminPutSchedule).toHaveBeenCalledWith('k', {
      paused: false, exact: true, days: [1, 2, 3, 4, 5, 6], times: ['09:00', '18:00', '12:00'],
    });
  });

  it('ошибка 400 — текст ошибки на экране, настройки не меняются', async () => {
    m.adminPutSchedule.mockRejectedValue(new Error('Нужно от 1 до 4 времён'));
    render(<HealthyAdultSchedule adminKey="k" />);
    await screen.findByText(/Следующий пост/);
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Нужно от 1 до 4 времён');
    expect(screen.getByText(/Следующий пост/)).toBeTruthy();
  });

  it('«Пауза» шлёт paused: true, затем «Канал на паузе» и «Возобновить»', async () => {
    m.adminPutSchedule.mockImplementation(async (_k: string, b: object) => ({ ...view, ...b, nextPostAt: null }));
    render(<HealthyAdultSchedule adminKey="k" />);
    await screen.findByText(/Следующий пост/);
    fireEvent.click(screen.getByRole('button', { name: 'Пауза' }));
    expect(await screen.findByText('Канал на паузе')).toBeTruthy();
    expect(m.adminPutSchedule.mock.calls[0][1].paused).toBe(true);
    expect(screen.getByRole('button', { name: 'Возобновить' })).toBeTruthy();
  });
});
