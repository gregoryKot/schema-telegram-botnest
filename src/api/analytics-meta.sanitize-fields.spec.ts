import { ANALYTICS_EVENTS } from '../analytics/analytics.constants';
import { sanitizeFieldsMeta } from './analytics-meta.sanitize-fields';
import { sanitizeMeta } from './analytics-meta.sanitize';
import { hasCabinetMeta } from './analytics-meta.sanitize-cabinet';

// Шов таблицы полей и общего sanitizeMeta: таблица читается первой.
describe('sanitizeFieldsMeta', () => {
  it('не перехватывает события из других санитайзеров', () => {
    const shadowed = ANALYTICS_EVENTS.filter(
      (n) =>
        (hasCabinetMeta(n) || /^(login_|case_|screen_)/.test(n)) &&
        sanitizeFieldsMeta(n, {}) !== null,
    );
    expect(shadowed).toEqual([]);
  });

  it('событие из таблицы без годных полей не уходит в общий разбор', () => {
    expect(sanitizeFieldsMeta('share_card', { kind: 'pii' })).toEqual({
      meta: undefined,
    });
    expect(sanitizeMeta('share_card', { kind: 'pii' })).toBeUndefined();
  });
});
