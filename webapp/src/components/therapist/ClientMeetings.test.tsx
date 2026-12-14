// @vitest-environment jsdom
// Тело редактора «Встреч» в шапке: три строки ключ-значение; незаданное — «Указать →», заданное — «Изменить →».
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import type { TherapyClientSummary } from '../../api';
import { ClientMeetings } from './ClientMeetings';
import { meetingsEmpty } from './clientMeetingsModel';
import { sessionRelative } from './sessionRelative';
import { makeClientDetail } from './clientDetail.test-helpers';

afterEach(cleanup);

const client = (over: Partial<TherapyClientSummary> = {}) =>
  ({ telegramId: 7, urlCode: 'aaaaaaah', name: 'Анна', streak: 0, meetingDays: [], nextSession: null, therapyStartDate: null, ...over }) as unknown as TherapyClientSummary;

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

describe('sessionRelative', () => {
  const today = '2026-12-03';
  it('сегодня, завтра, послезавтра, затем «через N дней» с верным склонением', () => {
    expect(sessionRelative('2026-12-03T07:00', today)).toBe('сегодня');
    expect(sessionRelative('2026-12-04', today)).toBe('завтра');
    expect(sessionRelative('2026-12-05T07:00', today)).toBe('послезавтра');
    expect(sessionRelative('2026-12-06', today)).toBe('через 3 дня');
    expect(sessionRelative('2026-12-08', today)).toBe('через 5 дней');
    expect(sessionRelative('2026-12-24', today)).toBe('через 21 день');
    expect(sessionRelative('2026-12-25', today)).toBe('через 22 дня');
    expect(sessionRelative('2026-12-14', today)).toBe('через 11 дней');
  });
  it('граница месяца и года — по календарю; прошедшая и мусор — пустая строка', () => {
    expect(sessionRelative('2027-01-03', '2026-12-31')).toBe('через 3 дня');
    expect(sessionRelative('2026-12-02T10:00', today)).toBe('');
    expect(sessionRelative('', today)).toBe('');
  });
});

describe('ClientMeetings', () => {
  it('ничего не задано — три строки с «Указать →»', () => {
    const { container } = render(<ClientMeetings selectedClient={client()} detail={makeClientDetail()} />);
    expect(container.querySelectorAll('.tk-meet-row').length).toBe(3);
    expect(screen.getAllByRole('button', { name: 'Указать →' }).length).toBe(3);
  });

  it('задано одно поле — оно с «Изменить →», остальные — «Указать →»', () => {
    render(<ClientMeetings selectedClient={client({ therapyStartDate: '2026-01-10' })} detail={makeClientDetail()} />);
    expect(screen.getAllByRole('button', { name: 'Указать →' }).length).toBe(2);
    expect(screen.getByRole('button', { name: 'Изменить →' })).toBeTruthy();
  });
});
