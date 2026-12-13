// Заметка «О клиенте» в общем поиске: слово из заметки находит клиента, подзаголовок — кусок заметки;
// пустая заметка индекс не ломает, совпадение по имени заметку не показывает.
import { describe, it, expect, vi } from 'vitest';
import type { TherapyClientSummary } from '../../api';
import { buildPaletteRows, type PaletteInput } from './paletteRows';
import { memoSnippet } from './clientMemoSnippet';
import { codeOf } from '../therapist/clientDetail.test-helpers';


const client = (telegramId: number, name: string, memo?: string | null): TherapyClientSummary => ({
  telegramId, urlCode: codeOf(telegramId), name, clientAlias: null, memo, streak: 0, lastActiveDate: null, todayIndex: null, recentIndexHistory: [],
  relationCreatedAt: '2026-01-01', therapyStartDate: null, nextSession: null, meetingDays: [], schemaIds: [],
});
const MEMO = 'Пришла после развода, долго говорили про работу. Боится оставаться одна по вечерам, '
  + 'особенно в выходные; на сессиях часто уходит в Отстранённого Защитника и шутит.';
const CLIENTS = [client(1, 'Анна', MEMO), client(2, 'Борис', ''), client(3, 'Вера', null), client(4, 'Глеб')];
const runClient = vi.fn();
const input = (query: string, clients = CLIENTS, screenShare = false): PaletteInput => ({
  query, tr: (ty: string) => ty, therapist: true, therapistMode: true, screenShare, clients, guide: null,
  own: { tasks: [], plans: [] }, casework: [], articles: [], recent: [], assign: null,
  run: { client: runClient } as unknown as PaletteInput['run'],
});
const clientRowsOf = (query: string, clients?: TherapyClientSummary[], screenShare?: boolean) =>
  buildPaletteRows(input(query, clients, screenShare)).filter((r) => r.kind === 'client');

describe('заметка «О клиенте» в общем поиске', () => {
  it('слово из заметки находит клиента; строка ведёт на карточку, подзаголовок — кусок заметки', () => {
    const [row, ...rest] = clientRowsOf('выходные');
    expect(rest).toEqual([]);
    expect(row.label).toBe('Анна');
    expect(row.sub).toContain('выходные');
    expect(row.sub?.startsWith('…')).toBe(true);
    expect(row.sub!.length).toBeLessThan(MEMO.length);
    row.action();
    expect(runClient).toHaveBeenCalledWith(codeOf(1));
  });

  it('совпадение по имени — подзаголовок прежний, без заметки', () => {
    const [row] = clientRowsOf('анна');
    expect(row.label).toBe('Анна');
    expect(row.sub).not.toContain('развода');
  });

  it('пустая и отсутствующая заметка не ломают поиск по имени', () => {
    expect(clientRowsOf('борис').map((r) => r.label)).toEqual(['Борис']);
    expect(clientRowsOf('вера').map((r) => r.label)).toEqual(['Вера']);
    expect(clientRowsOf('развод', [client(2, 'Борис', ''), client(3, 'Вера', null)])).toEqual([]);
  });

  it('«Показ экрана»: слово из заметки клиента не находит и заметку не показывает', () => {
    const rows = buildPaletteRows(input('выходные', CLIENTS, true));
    expect(rows.some((r) => r.kind === 'client' || r.sub?.includes('выходные'))).toBe(false);
  });

  it('переносы строк заметки в подзаголовке — пробелы', () => {
    expect(memoSnippet('Анна', 'первая строка\n\nвторая строка', 'вторая')).toBe('первая строка вторая строка');
    expect(memoSnippet('Анна', '   ', 'что-то')).toBeNull();
    expect(memoSnippet('Анна', 'текст', '')).toBeNull();
  });
});
