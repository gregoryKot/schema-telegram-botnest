import { afterEach, describe, expect, it, vi } from 'vitest';
import { REQUEST_KEY_HEADER, requestKeyFor } from './requestKey';

const send = (body: string, path = '/api/diary/schema', method = 'POST') =>
  requestKeyFor(method, path, body);
const keyOf = (r: ReturnType<typeof send>) => r.headers[REQUEST_KEY_HEADER];

afterEach(() => vi.useRealTimers());

describe('requestKeyFor', () => {
  it('повтор того же тела после сбоя — тот же ключ, после успеха — новый', () => {
    const first = send('{"a":1}');
    const retry = send('{"a":1}');
    expect(keyOf(first)).toMatch(/^[0-9a-f]{32}$/);
    expect(keyOf(retry)).toBe(keyOf(first));
    retry.settle();
    expect(keyOf(send('{"a":1}'))).not.toBe(keyOf(first));
  });

  it('другой текст или другой путь — другой ключ', () => {
    const base = keyOf(send('{"b":1}'));
    expect(keyOf(send('{"b":2}'))).not.toBe(base);
    expect(keyOf(send('{"b":1}', '/api/diary/mode'))).not.toBe(base);
  });

  it('через десять минут ключ забыт', () => {
    vi.useFakeTimers();
    const base = keyOf(send('{"c":1}'));
    vi.advanceTimersByTime(10 * 60_000 + 1);
    expect(keyOf(send('{"c":1}'))).not.toBe(base);
  });

  it('не создающий запрос — без ключа', () => {
    expect(send('{}', '/api/settings').headers).toEqual({});
    expect(send('{}', '/api/diary/schema', 'DELETE').headers).toEqual({});
    expect(requestKeyFor('POST', '/api/plan', undefined).headers).toEqual({});
  });
});
