// Сверка входа (/auth/confirm): в meta доезжают только via/outcome из
// allow-list — код билета, устройство и любой текст отбрасываются (№7).
import { sanitizeMeta } from '../api/analytics-meta.sanitize';
import type { AnalyticsEventName } from './analytics.constants';
import {
  LOGIN_CONFIRM_OUTCOMES,
  LOGIN_CONFIRM_VIAS,
} from './login-confirm-events.constants';

describe('sanitizeMeta: сверка входа', () => {
  it.each(LOGIN_CONFIRM_VIAS)('открытие: via=%s, код режется', (via) => {
    expect(
      sanitizeMeta('login_confirm_open', { via, code: 'ABCD-1234' }),
    ).toEqual({ via });
  });

  it.each(LOGIN_CONFIRM_OUTCOMES)('исход: outcome=%s', (outcome) => {
    expect(
      sanitizeMeta('login_confirm_result', { outcome, device: 'iPhone' }),
    ).toEqual({ outcome });
  });

  it.each([
    ['login_confirm_open', { via: 'evil' }],
    ['login_confirm_open', { outcome: 'confirmed' }],
    ['login_confirm_result', { outcome: 5 }],
    ['login_confirm_result', {}],
  ])('незнакомое → undefined (%s %j)', (name, meta) => {
    expect(sanitizeMeta(name as AnalyticsEventName, meta)).toBeUndefined();
  });
});
