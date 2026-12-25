// @vitest-environment jsdom
// «Следующая сессия» и строка «Встреча» в шапке не показывают прошедшую дату: при днях
// встреч она переезжает на ближайший такой день (2026-10: «Сб, 17 окт» при
// сегодняшнем 26-м). Логика переноса — shared/src/therapy/upcomingSession.
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { NextSessionCard, StartDateCard } from './ClientSessionInfoCards';
import { ClientHeaderBadges } from './ClientHeaderBadges';
import { meetingEyebrow } from './clientMeetingsModel';
import { upcomingSession } from '../../../../shared/src/therapy/upcomingSession';
import type { TherapyClientSummary } from '../../api';
import { makeClientDetail } from './clientDetail.test-helpers';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-10-26T12:00:00Z')); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

const client = (o: Partial<TherapyClientSummary>) =>
  ({ telegramId: -1, urlCode: 'nnnnnnnb', offline: true, streak: 0, meetingDays: [], nextSession: null, ...o }) as unknown as TherapyClientSummary;
const detail = (setLocalNextSession = vi.fn()) =>
  makeClientDetail({ setLocalNextSession });

describe('ближайшая сессия в карточке клиента', () => {
  it('прошедшая дата при еженедельной субботе — ближайшая суббота, правка начинается с неё', () => {
    const setLocal = vi.fn();
    render(<NextSessionCard selectedClient={client({ nextSession: '2026-10-17T07:00', meetingDays: [6] })} detail={detail(setLocal)} />);
    expect(screen.getByText('Сб, 31 окт · 07:00')).toBeTruthy();
    expect(screen.queryByText(/17 окт/)).toBeNull();
    fireEvent.click(screen.getByText('Изменить →'));
    expect(setLocal).toHaveBeenCalledWith('2026-10-31T07:00');
  });

  it('«Следующая сессия» в правке — день словами, не mm/dd/yyyy; смена дня сохраняет время', () => {
    const setLocal = vi.fn();
    const d = makeClientDetail({ editingNextSession: true, localNextSession: '2026-11-03T18:30', setLocalNextSession: setLocal });
    const { container } = render(<NextSessionCard selectedClient={client({})} detail={d} />);
    expect(container.querySelector('.ds-date')?.textContent).toBe('3 ноября');
    fireEvent.change(screen.getByLabelText('День сессии'), { target: { value: '2026-11-26' } });
    expect(setLocal).toHaveBeenCalledWith('2026-11-26T18:30');
  });

  it('прошедшая дата без дней встреч — «Не установлена», строки «Встреча» в шапке нет', () => {
    const c = client({ nextSession: '2026-10-17T07:00' });
    render(<><NextSessionCard selectedClient={c} detail={detail()} /><ClientHeaderBadges client={c} /></>);
    // Незаполненное — тихо (--text-sub через tk-meet-none), не крупным текстом на тёмной плитке (b30).
    expect(screen.getByText('Не установлена').className).toBe('tk-meet-none');
    expect(screen.getByText('Указать →')).toBeTruthy();
    expect(screen.queryByText('Встреча')).toBeNull();
  });

  it('eyebrow шапки показывает ту же ближайшую дату, что строка «Следующая сессия»', () => {
    const c = client({ nextSession: '2026-10-17T07:00', meetingDays: [6] });
    expect(meetingEyebrow(upcomingSession(c.nextSession, c.meetingDays)!)).toBe('Сб, 31 окт в 07:00');
  });

  it('«Начало терапии»: без даты — «Не указана» и «Указать →», с датой — «Изменить →»', () => {
    const setLocal = vi.fn();
    const d = makeClientDetail({ setLocalStartDate: setLocal });
    const { unmount } = render(<StartDateCard selectedClient={client({ therapyStartDate: null })} detail={d} />);
    expect(screen.getByText('Не указана').className).toBe('tk-meet-none');
    fireEvent.click(screen.getByText('Указать →'));
    expect(setLocal).toHaveBeenCalledWith('');
    unmount();
    render(<StartDateCard selectedClient={client({ therapyStartDate: '2026-01-15' })} detail={d} />);
    fireEvent.click(screen.getByText('Изменить →'));
    expect(setLocal).toHaveBeenCalledWith('2026-01-15');
  });

  it('«Начало терапии» моментом ISO — правка начинается с того же дня, сохранение шлёт YYYY-MM-DD', () => {
    const setLocal = vi.fn();
    render(<StartDateCard selectedClient={client({ therapyStartDate: '2026-09-03T00:00:00.000Z' })} detail={makeClientDetail({ setLocalStartDate: setLocal })} />);
    fireEvent.click(screen.getByText('Изменить →'));
    expect(setLocal).toHaveBeenCalledWith('2026-09-03');
  });

  it('«Начало терапии» в правке — поле даты с lang="ru"; значение — ISO, как и без lang', () => {
    const d = makeClientDetail({ editingStartDate: true, localStartDate: '2026-01-15' });
    render(<StartDateCard selectedClient={client({ therapyStartDate: '2026-01-15' })} detail={d} />);
    const input = screen.getByLabelText('Начало терапии') as HTMLInputElement;
    expect(input.lang).toBe('ru');
    expect(input.value).toBe('2026-01-15');
  });
});
