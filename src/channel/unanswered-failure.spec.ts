import { isUnansweredFailure } from './unanswered-failure';

const fetchFailed = (cause: object) =>
  Object.assign(new TypeError('fetch failed'), { cause });

describe('isUnansweredFailure: мог ли запрос дойти', () => {
  it.each([
    new DOMException('timeout', 'TimeoutError'),
    new DOMException('aborted', 'AbortError'),
    fetchFailed({ code: 'ECONNRESET', message: 'read ECONNRESET' }),
    fetchFailed({ code: 'UND_ERR_HEADERS_TIMEOUT' }),
  ])('мог: %s', (err) => {
    expect(isUnansweredFailure(err)).toBe(true);
  });

  it.each([
    fetchFailed({ code: 'ENOTFOUND' }),
    fetchFailed({ code: 'UND_ERR_CONNECT_TIMEOUT' }),
    fetchFailed({
      code: 'ECONNRESET',
      message: 'before secure TLS connection was established',
    }),
    new Error('429: too many requests'),
    null,
  ])('не мог: %s', (err) => {
    expect(isUnansweredFailure(err)).toBe(false);
  });
});
