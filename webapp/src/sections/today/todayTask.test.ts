import { describe, it, expect } from 'vitest';
import type { UserTask } from '../../api';
import { otherTasksCount, pickTodayTask, todayTaskMeta } from './todayTask';
import { diaryTileMeta, trackerTileMeta } from './todayFeedModel';
import { TASK_OPTIONS } from '../../components/taskCreate/taskOptions';

const task = (id: number, over: Partial<UserTask> = {}): UserTask => ({
  id, assignedBy: 9 as UserTask['assignedBy'], type: 'flashcard', text: `Задание ${id}`, targetDays: null, needId: null,
  dueDate: null, done: null, completedAt: null, createdAt: '2026-12-22T10:00:00.000Z', ...over,
});

describe('pickTodayTask', () => {
  it('ближний срок первым, без срока — последними', () => {
    const list = [task(1), task(2, { dueDate: '2026-12-30' }), task(3, { dueDate: '2026-12-28' })];
    expect(pickTodayTask(list)?.id).toBe(3);
  });

  it('при равном сроке — старшее по созданию', () => {
    const list = [
      task(1, { dueDate: '2026-12-29', createdAt: '2026-12-23T10:00:00.000Z' }),
      task(2, { dueDate: '2026-12-29', createdAt: '2026-12-21T10:00:00.000Z' }),
    ];
    expect(pickTodayTask(list)?.id).toBe(2);
  });

  it('своя цель, сделанное сегодня, закрытое и то, что нечем открыть, карточку не занимают', () => {
    const list = [
      task(1, { assignedBy: null }),
      task(2, { type: 'tracker_streak', doneToday: true }),
      task(3, { done: false }),
      task(4, { type: 'неизвестный_тип' }),
    ];
    expect(pickTodayTask(list)).toBeNull();
    expect(pickTodayTask([...list, task(5, { type: 'custom' })])?.id).toBe(5);
  });

  it('«ещё» — остальные задания терапевта в списке, свои цели не в счёт', () => {
    const list = [task(1), task(2, { doneToday: true }), task(3, { assignedBy: null })];
    expect(otherTasksCount(list, 1)).toBe(1);
  });
});

describe('подпись своего задания', () => {
  it('поясняет кнопку «Готово»; срок — строкой выше, если он есть', () => {
    expect(todayTaskMeta(task(1, { type: 'custom' }), '2026-12-25')).toBe('Отметить, когда сделано');
    expect(todayTaskMeta(task(1, { type: 'custom', dueDate: '2026-12-29' }), '2026-12-25').split('\n')).toHaveLength(2);
  });

  it('задание что-то записать говорит, где писать: поля ввода у карточки нет', () => {
    expect(todayTaskMeta(task(1, { type: 'custom', text: 'Запиши три случая' }), '2026-12-25')).toContain('Писать — в «Дневнике» или на бумаге');
    expect(todayTaskMeta(task(1, { type: 'custom', text: 'Записать 5 эпизодов' }), '2026-12-25')).toContain('в «Дневнике»');
    for (const text of ['Записаться к врачу', 'Запишись в бассейн', 'Запишитесь на танцы']) {
      expect(todayTaskMeta(task(1, { type: 'custom', text }), '2026-12-25')).toBe('Отметить, когда сделано');
    }
  });
});

describe('todayTaskMeta', () => {
  it('срок — календарный день с днём недели', () => {
    expect(todayTaskMeta(task(1, { dueDate: '2026-12-29' }), '2026-12-26')).toMatch(/^до вторника, 29 декабря/);
  });

  it('прошедший срок назван прямо, сам день срока — ещё не прошедший', () => {
    expect(todayTaskMeta(task(1, { dueDate: '2026-12-22' }), '2026-12-26')).toMatch(/^срок был до вторника, 22 декабря/);
    expect(todayTaskMeta(task(1, { dueDate: '2026-12-26' }), '2026-12-26')).toMatch(/^до субботы/);
  });

  it('у серии — прогресс, а не срок; без срока — пусто', () => {
    const streak = task(1, { type: 'tracker_streak', targetDays: 7, progress: 3, dueDate: '2026-12-29' });
    expect(todayTaskMeta(streak, '2026-12-26')).toBe('3 из 7 дней');
    expect(todayTaskMeta(task(2), '2026-12-26')).toBe('');
  });
});

describe('подписи плиток рядом с заданием', () => {
  it('трекер «не отмечено», остальные состояния прежние', () => {
    expect(trackerTileMeta({ filled: 0, total: 5, index: null }, true)).toBe('Ещё не отмечено · ≈1\u00a0мин');
    expect(trackerTileMeta({ filled: 2, total: 5, index: 4 }, true)).toBe('Заполнено 2 из 5 · продолжить');
  });

  it('дневник — короткая подпись «запись …»', () => {
    const at = new Date(Date.now() - 3 * 86_400_000).toISOString();
    expect(diaryTileMeta(true, 0, at, true)).toBe('запись 3 дн. назад');
    expect(diaryTileMeta(true, 0, at)).toBe('Последняя запись — 3 дн. назад');
  });
});

describe('выбор задания', () => {
  it('в подписях нет буквы N вместо числа дней — число выбирают следующим шагом', () => {
    expect(TASK_OPTIONS.filter((o) => /\sN\s/.test(o.sub))).toEqual([]);
  });
});
