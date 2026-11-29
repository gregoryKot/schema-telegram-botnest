import { describe, it, expect, vi } from 'vitest';
import { GUIDE_ARTICLE_KINDS } from '../schemaTherapy/guide/address/addressFormat';
import {
  THERAPY_PLAN_ITEM_ADDED_EVENT,
  THERAPY_PLAN_ITEM_STATUS_EVENT,
  trackPlanItemAdded,
  trackPlanItemStatus,
} from './planAnalytics';
import { PLAN_SOURCE_KINDS, planSourceKind } from './planSourceKind';

describe('planAnalytics', () => {
  it('шлёт имена из констант и только известные поля', () => {
    const api = { trackEvent: vi.fn() };
    trackPlanItemAdded(api, 'between', 'mode:vulnerable_child/betweenSessions');
    trackPlanItemStatus(api, 'done', true);
    expect(api.trackEvent.mock.calls).toEqual([
      [
        THERAPY_PLAN_ITEM_ADDED_EVENT,
        { rubric: 'between', fromGuide: true, sourceKind: 'mode' },
      ],
      [THERAPY_PLAN_ITEM_STATUS_EVENT, { status: 'done', inPhase: true }],
    ]);
  });

  it('вид источника — из адреса раздела; свой пункт — без вида', () => {
    const api = { trackEvent: vi.fn() };
    trackPlanItemAdded(api, 'custom');
    trackPlanItemAdded(api, 'safety', 'concern:depression/crisis');
    expect(api.trackEvent.mock.calls.map((c) => c[1])).toEqual([
      { rubric: 'custom', fromGuide: false },
      { rubric: 'safety', fromGuide: true, sourceKind: 'concern' },
    ]);
  });

  it('planSourceKind: «Для терапевта» — practice, остальные виды — как в адресе, не адрес — null', () => {
    expect(planSourceKind('note:first_sessions/points')).toBe('practice');
    for (const kind of GUIDE_ARTICLE_KINDS)
      expect(PLAN_SOURCE_KINDS).toContain(planSourceKind(`${kind}:x/goal`));
    expect(planSourceKind('не адрес')).toBeNull();
    expect(planSourceKind(null)).toBeNull();
  });
});
