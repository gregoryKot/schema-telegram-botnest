// @vitest-environment jsdom
// Шов «план карточки → правка → поздний ответ»: первый GET ушёл до правки и не затирает её ни на вкладке, ни в карточке.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import type { TherapyPath } from '../../../../../shared/src/therapy/path/pathModel';

const h = vi.hoisted(() => ({
  getTherapyPlan: vi.fn(), updatePlanItem: vi.fn(), createPlanItems: vi.fn(), trackEvent: vi.fn(),
  getTherapyPath: vi.fn(), createTherapyPath: vi.fn(),
}));
vi.mock('../../../api', () => ({ api: h, reportClientError: vi.fn() }));

import { usePlanItems } from './usePlanItems';
import { usePath } from './path/usePath';

const T = '2026-01-10T12:00:00.000Z';
const item = (over: Partial<PlanItem>): PlanItem => ({
  id: 1, rubric: 'custom', text: 'письмо', status: 'planned', position: 0,
  sourceAddress: null, source: null, taskId: null, phaseId: null, createdAt: T, updatedAt: T, ...over,
});
const built = { id: 5, phases: [] } as unknown as TherapyPath;

/** Ответы GET по порядку запросов: тест сам решает, когда придёт каждый. */
function replies<T>(get: { mockImplementation: (fn: () => Promise<T>) => unknown }) {
  const open: ((v: T) => void)[] = [];
  get.mockImplementation(() => new Promise<T>((r) => { open.push(r); }));
  return { open, reply: (n: number, v: T) => act(async () => { open[n](v); await Promise.resolve(); }) };
}
beforeEach(() => vi.clearAllMocks());

describe('правка до первого ответа', () => {
  it('статус: поздний старый ответ не откатывает, вкладка перечитывает план', async () => {
    const plan = replies<PlanItem[]>(h.getTherapyPlan);
    h.updatePlanItem.mockResolvedValue(item({ status: 'done' }));
    const { result } = renderHook(() => usePlanItems('a', [item({})]));
    await waitFor(() => expect(plan.open).toHaveLength(1));
    await act(() => result.current.setStatus(item({}), 'done'));
    await plan.reply(0, [item({})]);
    expect(result.current.items?.[0].status).toBe('done');
    await waitFor(() => expect(plan.open).toHaveLength(2));
    await plan.reply(1, [item({ status: 'done' }), item({ id: 2 })]);
    expect(result.current.items?.map((i) => i.status)).toEqual(['done', 'planned']);
  });

  it('добавление: ответ, пришедший пока запрос в пути, не удваивает пункт', async () => {
    const plan = replies<PlanItem[]>(h.getTherapyPlan);
    let saved: (v: { items: PlanItem[] }) => void = () => undefined;
    h.createPlanItems.mockReturnValue(new Promise((r) => { saved = r; }));
    const { result } = renderHook(() => usePlanItems('a', [item({})]));
    await waitFor(() => expect(plan.open).toHaveLength(1));
    let adding: Promise<boolean> = Promise.resolve(false);
    act(() => { adding = result.current.addToPhase(null, 'custom', 'стул'); });
    await plan.reply(0, [item({}), item({ id: 2, text: 'стул' })]);
    await act(async () => { saved({ items: [item({ id: 2, text: 'стул' })] }); await adding; });
    expect(result.current.items?.map((i) => i.id)).toEqual([1, 2]);
  });

  it('путь: «пути нет», запрошенное до «Собрать путь», собранный путь не убирает', async () => {
    const path = replies<{ path: TherapyPath | null }>(h.getTherapyPath);
    h.createTherapyPath.mockResolvedValue({ path: built });
    const { result } = renderHook(() => usePath('a', null));
    await waitFor(() => expect(path.open).toHaveLength(1));
    await act(() => result.current.create('2026-01-10', 'general', []));
    await path.reply(0, { path: null });
    expect(result.current.path).toBe(built);
    await waitFor(() => expect(path.open).toHaveLength(2));
  });
});
