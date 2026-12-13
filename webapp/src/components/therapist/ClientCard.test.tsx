// @vitest-environment jsdom
// Плитка клиента: цвет — состояние, знак — буква имени, имя и одна строка «когда встреча»;
// у молчащего — сначала сколько молчит. Ни схем, ни индекса дня, ни полосок.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import type { TherapyClientSummary } from '../../api';
import { ClientCard } from './ClientCard';

afterEach(cleanup);

const client = (over: Partial<TherapyClientSummary>) => ({
  telegramId: 5, urlCode: 'aaaaaaaf', name: 'Аня', clientAlias: null, streak: 0, lastActiveDate: '2026-11-11', daysSinceActive: 1, todayIndex: null,
  recentIndexHistory: [7, 6], relationCreatedAt: '2026-01-01', therapyStartDate: null, nextSession: null,
  meetingDays: [], schemaIds: ['abandonment'], ...over,
}) as TherapyClientSummary;
const tile = (c: TherapyClientSummary, onOpen = vi.fn()) => {
  render(<ClientCard client={c} today="2026-11-12" onOpen={onOpen} />);
  return screen.getByRole('button');
};

describe('ClientCard — плитка клиента', () => {
  it('в ритме: мох, буква, имя и «Встреча не назначена»; без схем и полосок', () => {
    const b = tile(client({}));
    expect(b.style.getPropertyValue('--h')).toBe('145');
    expect(b.querySelector('svg.tc-letter line, svg.tc-letter path')).toBeTruthy();
    expect(b.textContent).toBe('АняВстреча не назначена');
    expect(b.querySelector('.ds-spark, .tc-schemas')).toBeNull();
  });
  it('молчит: роза, «Не заходит N дней» жирным цветом предупреждения', () => {
    const b = tile(client({ lastActiveDate: '2026-11-03', daysSinceActive: 9 }));
    expect(b.style.getPropertyValue('--h')).toBe('25');
    expect(b.querySelector('.tc-alert b')?.textContent).toBe('Не заходит 9\u00a0дней');
  });
  it('без приложения: тёплая солома, без слова «офлайн»', () => {
    const b = tile(client({ telegramId: -3, urlCode: 'nnnnnnnd', offline: true }));
    expect(b.style.getPropertyValue('--h')).toBe('85');
    expect(b.textContent).not.toMatch(/офлайн/i);
  });
  it('плитка — одна кнопка целиком: нажатие открывает клиента', () => {
    const onOpen = vi.fn();
    const c = client({});
    fireEvent.click(tile(c, onOpen));
    expect(onOpen).toHaveBeenCalledWith(c);
  });
});
