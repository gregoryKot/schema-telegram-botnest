import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlanItem } from '../../../../shared/src/therapy/plan/planItem';

vi.mock('../../api', () => ({ api: { getTherapyPath: vi.fn(), getTherapyPlan: vi.fn() }, reportClientError: vi.fn() }));
import { api, reportClientError } from '../../api';
import { loadClientPath, planSeed } from './clientPath';
import { cardSessionPlan } from './sessionPlanLoad';
import { loadClientPlan } from './useClientPlan';

const items = [{ id: 1, status: 'active', text: 'Письмо' } as PlanItem];
beforeEach(() => { vi.clearAllMocks(); vi.mocked(api.getTherapyPlan).mockResolvedValue(items); });

describe('путь в данных карточки', () => {
  it('план и путь приходят вместе: вкладки открываются без своего силуэта', async () => {
    vi.mocked(api.getTherapyPath).mockResolvedValue({ path: null });
    const plan = await loadClientPlan('ghjkmnpq');
    expect(plan).toEqual({ items, failed: false, path: null });
    expect(planSeed(plan)).toEqual({ items, path: null });
    expect(cardSessionPlan(plan)).toEqual({ items, path: null, failed: false });
  });

  it('сбой пути — не «пути нет»: «План» грузит сам, сбой ушёл отчётом, пункты сессии на месте', async () => {
    vi.mocked(api.getTherapyPath).mockRejectedValue(new Error('net'));
    expect(await loadClientPath('ghjkmnpq')).toBeUndefined();
    expect(reportClientError).toHaveBeenCalledWith(expect.objectContaining({ message: 'therapy path load failed' }));
    const plan = await loadClientPlan('ghjkmnpq');
    expect(planSeed(plan)).toBeNull();
    expect(cardSessionPlan(plan)?.items).toEqual(items);
  });

  it('сбой плана — ни одной вкладке нечего показать заранее', () => {
    const failed = { items: [], failed: true, path: null };
    expect(planSeed(failed)).toBeNull();
    expect(cardSessionPlan(failed)).toBeNull();
  });
});
