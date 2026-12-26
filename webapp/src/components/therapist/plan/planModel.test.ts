import { describe, it, expect } from 'vitest';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import { canAssign, cleanText, statusLabel, taskBadgeText } from './planModel';

const item = (over: Partial<PlanItem>): PlanItem => ({
  id: 1, rubric: 'custom', text: 'пункт', status: 'planned', position: 0,
  sourceAddress: null, source: null, taskId: null, phaseId: null, createdAt: '2026-11-17T00:00:00.000Z', updatedAt: '2026-11-17T00:00:00.000Z', ...over,
});

describe('статус', () => {
  it('подписи; неизвестный статус читается как «намечено»', () => {
    expect([statusLabel('planned'), statusLabel('active'), statusLabel('done')]).toEqual(['намечено', 'в работе', 'сделано']);
    expect(statusLabel('чужой')).toBe('намечено');
  });
});

describe('действия пункта', () => {
  it('«Дать заданием» — только «Между сессиями» без задания', () => {
    expect(canAssign({ rubric: 'between', taskId: null })).toBe(true);
    expect(canAssign({ rubric: 'between', taskId: 5 })).toBe(false);
    expect(canAssign({ rubric: 'session', taskId: null })).toBe(false);
    expect(canAssign({ rubric: 'custom', taskId: null })).toBe(false);
  });

  it('пустой текст не сохраняется, края обрезаются', () => {
    expect(cleanText('  \n ')).toBeNull();
    expect(cleanText('  стул  ')).toBe('стул');
  });
});

describe('taskBadgeText', () => {
  it('не выдан — метки нет; выдан — по состоянию задания', () => {
    expect(taskBadgeText(item({ taskId: null }))).toBeNull();
    expect(taskBadgeText(item({ taskId: 5 }))).toBe('выдано заданием');
    expect(taskBadgeText(item({ taskId: 5, taskDone: null }))).toBe('выдано заданием');
    expect(taskBadgeText(item({ taskId: 5, taskDone: true }))).toBe('выдано заданием · выполнено');
    expect(taskBadgeText(item({ taskId: 5, taskDone: false }))).toBe('выдано заданием · не вышло');
  });
});
