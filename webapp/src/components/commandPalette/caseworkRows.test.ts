// Пункты плана, выданные задания и карты в общем поиске кабинета: находятся по заголовку, ведут на вкладку
// карточки; пустые данные, «Показ экрана» и заголовок чужого (не из списка) клиента строк не дают.
import { describe, it, expect, vi } from 'vitest';
import type { TherapyClientSummary } from '../../api';
import { CASEWORK_GROUP, type CaseworkTitle } from './caseworkRows';
import { buildPaletteRows, type PaletteInput } from './paletteRows';

const client = (telegramId: number, name: string, urlCode: string): TherapyClientSummary => ({
  telegramId, name, clientAlias: null, streak: 0, lastActiveDate: null, todayIndex: null, recentIndexHistory: [],
  relationCreatedAt: '2026-01-01', therapyStartDate: null, nextSession: null, meetingDays: [], schemaIds: [], urlCode,
});
const CLIENTS = [client(1, 'Анна', 'abcdefgh'), client(-7, 'Борис', 'ccccdddd')];
const CASEWORK: CaseworkTitle[] = [
  { urlCode: 'abcdefgh', kind: 'plan', id: 10, title: 'Ослабить Карающего Критика' },
  { urlCode: 'ccccdddd', kind: 'task', id: 11, title: 'Дневник режимов три дня' },
  { urlCode: 'abcdefgh', kind: 'map', id: 12, title: 'Карта конфликта с мамой' },
  { urlCode: 'ghjkmnpq', kind: 'plan', id: 13, title: 'Карта чужого клиента' },
];
const path = vi.fn();
const input = (query: string, over: Partial<PaletteInput> = {}): PaletteInput => ({
  query, tr: (ty: string) => ty, therapist: true, therapistMode: true, screenShare: false, clients: CLIENTS, guide: null,
  own: { tasks: [], plans: [] }, casework: CASEWORK, articles: [], recent: [], assign: null,
  run: { path } as unknown as PaletteInput['run'], ...over,
});
const found = (query: string, over?: Partial<PaletteInput>) =>
  buildPaletteRows(input(query, over)).filter((r) => r.group === CASEWORK_GROUP);

describe('пункты плана, задания и карты в общем поиске', () => {
  it('пункт плана находится по названию и ведёт сразу к пункту в «Плане работы» клиента', () => {
    const [row, ...rest] = found('критик');
    expect(rest).toEqual([]);
    expect(row).toMatchObject({ label: 'Ослабить Карающего Критика', sub: 'Анна · План работы', key: 'casework:plan:10' });
    row.action();
    expect(path).toHaveBeenCalledWith('/cabinet/abcdefgh/plan?item=10');
  });

  it('выданное задание офлайн-клиента — на вкладку «Задания», карта — на «Графические карты»', () => {
    const [task] = found('дневник режимов');
    expect(task.sub).toBe('Борис · Задания');
    task.action();
    expect(path).toHaveBeenLastCalledWith('/cabinet/ccccdddd/tasks?task=11');
    const [map] = found('конфликт');
    expect(map.sub).toBe('Анна · Графические карты');
    map.action();
    expect(path).toHaveBeenLastCalledWith('/cabinet/abcdefgh/maps?map=12');
  });

  it('заголовок клиента не из списка, «Показ экрана» и пустой запрос строк не дают', () => {
    expect(found('карта').map((r) => r.label)).toEqual(['Карта конфликта с мамой']);
    expect(found('критик', { screenShare: true })).toEqual([]);
    expect(found('')).toEqual([]);
  });

  it('пустые данные индекс не ломают: клиенты и вкладки находятся как раньше', () => {
    expect(found('критик', { casework: [] })).toEqual([]);
    expect(buildPaletteRows(input('анна', { casework: [] })).some((r) => r.label === 'Анна')).toBe(true);
  });
});
