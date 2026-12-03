import { beforeEach, expect, it, vi } from 'vitest';

const { trackPublicEvent, trackEvent } = vi.hoisted(() => ({ trackPublicEvent: vi.fn(), trackEvent: vi.fn() }));
vi.mock('../../api', () => ({ api: { trackPublicEvent, trackEvent } }));

import { trackConfirmOpen, trackConfirmResult } from './loginConfirmTracking';

beforeEach(() => vi.clearAllMocks());

it('сверка входа уходит анонимным путём: сессии на экране может не быть', () => {
  trackConfirmOpen('manual');
  trackConfirmResult('notfound');
  expect(trackPublicEvent).toHaveBeenCalledWith('login_confirm_open', { via: 'manual' });
  expect(trackPublicEvent).toHaveBeenCalledWith('login_confirm_result', { outcome: 'notfound' });
  expect(trackEvent).not.toHaveBeenCalled();
});
