// @vitest-environment jsdom
// Лист клиента «Всех клиентов» (#1840, П1): оттенок по состоянию, без знака-картинки, встреча, схемы «ещё N»,
// полоски за 14 дней или «нет отметок»; у пропавшего — сколько молчит, у офлайн — приглашение.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import type { TherapyClientSummary } from '../../api';
import { SCHEMA_DOMAINS } from '../../schemaTherapyData';
import { ClientCard } from './ClientCard';

afterEach(cleanup);

const schemas = SCHEMA_DOMAINS.flatMap((d) => d.schemas).slice(0, 6);
const client = (over: Partial<TherapyClientSummary>) => ({
  telegramId: 5, name: 'Аня', clientAlias: null, streak: 0, lastActiveDate: null, todayIndex: null,
  recentIndexHistory: [], relationCreatedAt: '2026-01-01', therapyStartDate: null, nextSession: null,
  meetingDays: [], schemaIds: [], ...over,
}) as TherapyClientSummary;
const card = (c: TherapyClientSummary, tasksMark?: string) =>
  render(<ClientCard client={c} today="2026-11-12" onOpen={vi.fn()} tasksMark={tasksMark} />).container;
const text = (root: HTMLElement, sel: string) => root.querySelector(sel)?.textContent;
const hue = (root: HTMLElement) => (root.querySelector('.tc-paper') as HTMLElement).style.getPropertyValue('--h');

describe('ClientCard — лист клиента', () => {
  it('отмечается: шалфей без знака, схемы «две · ещё 4», полоски вместо «нет отметок»', () => {
    const root = card(client({
      todayIndex: 6, daysSinceActive: 0, streak: 12, schemaIds: schemas.map((s) => s.id),
      recentIndexHistory: [6, 5, null, 7],
    }));
    expect(hue(root)).toBe('135');
    expect(root.querySelector('svg')).toBeNull();
    expect(text(root, '.tc-schemas')).toMatch(/^[^·]+\u00a0· [^·]+\u00a0· ещё\u00a04$/);
    expect(text(root, '.tc-paper-sub')).toBe('активность сегодня · 12 дней подряд');
    expect(root.querySelectorAll('.tc-spark > i')).toHaveLength(4);
  });

  it('молчит: роза, «не заходит с …» и «нет отметок», без полосок', () => {
    const root = card(client({ lastActiveDate: '2026-11-03', daysSinceActive: 9 }));
    expect(hue(root)).toBe('25');
    expect(text(root, '.tc-silence')).toBe('не заходит с 3 ноября · 9 дней');
    expect(root.textContent).toContain('нет отметок');
    expect(root.querySelector('.tc-spark')).toBeNull();
  });

  it('офлайн: солома, «Встреча не назначена», статус и приглашение одной строкой, без полосок', () => {
    const root = card(client({ telegramId: -3 }));
    expect(hue(root)).toBe('70');
    expect(text(root, '.tc-when')).toBe('Встреча не назначена');
    expect(text(root, '.tc-paper-sub')).toBe('Офлайн · Пригласить в приложение');
    expect(text(root, '.tc-invite-cta')).toBe('Пригласить в приложение');
    expect(root.textContent).not.toContain('записи только в кабинете');
    expect(root.querySelector('.tc-spark, .tc-schemas')).toBeNull();
  });

  it('отметка о заданиях — рядом с активностью; без пропа её нет', () => {
    const mark = 'выполнено с прошлой встречи: 2';
    expect(text(card(client({ todayIndex: 6 }), mark), '.tc-tasks')).toBe(mark);
    cleanup();
    expect(card(client({ todayIndex: 6 })).textContent).not.toContain('выполнено');
  });

  it('лист — одна кнопка целиком: нажатие открывает клиента', () => {
    const onOpen = vi.fn();
    const c = client({ telegramId: -3 });
    const { getAllByRole } = render(<ClientCard client={c} today="2026-11-12" onOpen={onOpen} />);
    expect(getAllByRole('button')).toHaveLength(1);
    fireEvent.click(getAllByRole('button')[0]);
    expect(onOpen).toHaveBeenCalledWith(c);
  });
});
