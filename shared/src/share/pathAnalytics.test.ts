import { describe, it, expect, vi } from 'vitest';
import {
  trackPathCreated,
  trackPathClientOpened,
  trackPathDatesShifted,
  trackPathDraftBuilt,
  trackPathPhaseFinished,
  trackPathPhaseReopened,
  trackPathPhaseStarted,
  trackPathPrinted,
  trackPathTemplateDeleted,
  trackPathTemplateSaved,
  trackPathTemplateUsed,
  trackPlanSessionMarked,
  withPlanMarkTracking,
} from './pathAnalytics';

describe('pathAnalytics', () => {
  it('шлёт имена и только известные поля; своя фаза и пустой путь — custom и empty', () => {
    const api = { trackEvent: vi.fn() };
    trackPathCreated(api, 'general');
    trackPathCreated(api, null);
    trackPathPhaseStarted(api, 'bonding');
    trackPathPhaseFinished(api, null);
    trackPathPhaseReopened(api);
    trackPathDatesShifted(api);
    trackPathDraftBuilt(api, 4);
    trackPlanSessionMarked(api, 2);
    trackPathPrinted(api, 3);
    trackPathTemplateSaved(api, 2);
    trackPathTemplateUsed(api);
    trackPathTemplateDeleted(api);
    trackPathClientOpened(api);
    expect(api.trackEvent.mock.calls).toEqual([
      ['therapy_path_created', { template: 'general' }],
      ['therapy_path_created', { template: 'empty' }],
      ['therapy_path_phase_started', { phase: 'bonding' }],
      ['therapy_path_phase_finished', { phase: 'custom' }],
      ['therapy_path_phase_reopened'],
      ['therapy_path_dates_shifted'],
      ['therapy_path_draft_built', { picked: 4 }],
      ['therapy_plan_session_marked', { items: 2 }],
      ['therapy_path_printed', { phases: 3 }],
      ['therapy_path_template_saved', { phases: 2 }],
      ['therapy_path_template_used'],
      ['therapy_path_template_deleted'],
      ['therapy_path_client_opened'],
    ]);
  });

  it('отметки в итогах: без пунктов не шлётся; после отказа сервера не шлётся', async () => {
    const api = { trackEvent: vi.fn() };
    const ok = withPlanMarkTracking(api, (_c: string, ids: number[]) =>
      Promise.resolve(ids),
    );
    await ok('7', []);
    expect(api.trackEvent).not.toHaveBeenCalled();
    await ok('7', [1, 2, 3]);
    expect(api.trackEvent).toHaveBeenCalledWith('therapy_plan_session_marked', {
      items: 3,
    });
    api.trackEvent.mockClear();
    const fail = withPlanMarkTracking(api, (_c: string, _ids: number[]) =>
      Promise.reject(new Error('x')),
    );
    await expect(fail('7', [1])).rejects.toThrow();
    expect(api.trackEvent).not.toHaveBeenCalled();
    // Сервер добавил пункты техник: считается список из ответа, а не отправленный.
    const server = withPlanMarkTracking(api, (_c: string, _ids: number[]) =>
      Promise.resolve({ planItemIds: [1, 9] }),
    );
    await server('7', []);
    expect(api.trackEvent).toHaveBeenCalledWith('therapy_plan_session_marked', {
      items: 2,
    });
  });
});
