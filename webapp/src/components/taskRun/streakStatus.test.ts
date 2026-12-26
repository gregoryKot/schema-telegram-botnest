import { describe, it, expect } from 'vitest';
import { streakStatus } from './streakStatus';
import type { UserTask } from '../../api';

const task = (over: Partial<UserTask>): UserTask => ({
  id: 1, assignedBy: 9, type: 'diary_streak', text: '', targetDays: 7, needId: null,
  dueDate: null, done: null, completedAt: null, createdAt: '2026-10-01T00:00:00Z', ...over,
});

describe('streakStatus', () => {
  it('набранный progress — серия закончена, даже если done ещё не стоит', () => {
    expect(streakStatus(1, [task({ progress: 7 })], [])).toEqual({ kind: 'finished' });
  });
  it('остаток склоняется', () => {
    expect(streakStatus(1, [task({ progress: 6, doneToday: true })], [])).toEqual({ kind: 'progress', counted: true, text: '6 из 7 дней, остался 1.' });
  });
  it('просроченная (done: false) и неизвестный прогресс — сказать нечего', () => {
    expect(streakStatus(1, [], [task({ done: false })])).toBeNull();
    expect(streakStatus(1, [task({})], [])).toBeNull();
  });
});
