// @vitest-environment jsdom
// «Встречи» сайдбара «Обзора»: пока не задано ничего — одна строка вместо трёх «не указано»;
// задано хоть одно поле — три строки ключ-значение, как раньше.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import type { TherapyClientSummary } from '../../api';
import { ClientMeetings } from './ClientMeetings';
import { meetingsEmpty } from './clientMeetingsModel';
import { makeClientDetail } from './clientDetail.test-helpers';

afterEach(cleanup);

const client = (over: Partial<TherapyClientSummary> = {}) =>
  ({ telegramId: 7, name: 'Анна', streak: 0, meetingDays: [], nextSession: null, therapyStartDate: null, ...over }) as unknown as TherapyClientSummary;

describe('meetingsEmpty', () => {
  it('пусто — только когда нет ни будущей сессии, ни дней, ни даты начала', () => {
    expect(meetingsEmpty(client())).toBe(true);
    expect(meetingsEmpty(client({ meetingDays: undefined }))).toBe(true);
    expect(meetingsEmpty(client({ nextSession: '2000-01-01T10:00' }))).toBe(true); // прошедшая сессия — не «ближайшая»
    expect(meetingsEmpty(client({ nextSession: '2999-01-01T10:00' }))).toBe(false);
    expect(meetingsEmpty(client({ meetingDays: [2] }))).toBe(false);
    expect(meetingsEmpty(client({ therapyStartDate: '2026-01-10' }))).toBe(false);
  });
});

describe('ClientMeetings', () => {
  it('ничего не задано — одна строка; «Указать» раскрывает три строки и открывает дату сессии', () => {
    const setEditingNextSession = vi.fn();
    const setLocalNextSession = vi.fn();
    const { container } = render(<ClientMeetings selectedClient={client()} detail={makeClientDetail({ setEditingNextSession, setLocalNextSession })} />);
    expect(container.querySelectorAll('.tk-meet-row').length).toBe(1);
    expect(screen.getByText('Встречи не настроены')).toBeTruthy();
    expect(screen.queryByText('Не установлена')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Указать →' }));
    expect(setEditingNextSession).toHaveBeenCalledWith(true);
    expect(setLocalNextSession).toHaveBeenCalledWith('');
    expect(container.querySelectorAll('.tk-meet-row').length).toBe(3);
    expect(screen.getByRole('heading', { name: 'Встречи' })).toBeTruthy();
  });

  it('задано одно поле — три строки: заданное значением, остальные — «Указать →»', () => {
    const { container } = render(<ClientMeetings selectedClient={client({ therapyStartDate: '2026-01-10' })} detail={makeClientDetail()} />);
    expect(container.querySelectorAll('.tk-meet-row').length).toBe(3);
    expect(screen.queryByText('Встречи не настроены')).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Указать →' }).length).toBe(2);
    expect(screen.getByRole('button', { name: 'Изменить →' })).toBeTruthy();
  });
});
