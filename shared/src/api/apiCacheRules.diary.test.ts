// Запись дневника двигает серию, достижения и задания-серии — их GET-кэш
// обязан сбрасываться и при создании, и при удалении (правило №31).
import { describe, it, expect } from 'vitest';
import { RULES } from './apiCacheRules.data';

function targetsOf(method: string, url: string): unknown[] {
  return RULES.filter(
    (r) => r.method === method && r.pattern.test(url),
  ).flatMap((r) => r.targets?.(url.match(r.pattern)!, undefined) ?? []);
}

const DERIVED = [
  '/api/streak',
  '/api/achievements',
  '/api/insights',
  '/api/therapy/tasks',
  '/api/therapy/tasks/history',
];

describe.each(['schema', 'mode', 'gratitude'])('дневник %s', (kind) => {
  it.each([
    ['POST', `/api/diary/${kind}`],
    ['DELETE', `/api/diary/${kind}/42`],
  ])('%s %s сбрасывает зависимые чтения', (method, url) => {
    const targets = targetsOf(method, url);
    for (const key of DERIVED) expect(targets).toContain(key);
    expect(targets).toContainEqual({ prefix: `/api/diary/${kind}` });
  });
});
