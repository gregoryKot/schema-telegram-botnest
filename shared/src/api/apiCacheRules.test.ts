// Карта «мутация → инвалидация» (apiCacheRules.ts): каждая мутация сбрасывает
// СВОИ ключи и не трогает посторонние — иначе либо пользователь видит старые
// данные после сохранения, либо кеш обнуляется целиком без смысла.
import { describe, it, expect, beforeEach, vi, type Mock } from 'vitest';
import { cachedGet, clearApiCache } from './apiCache';
import { applyMutationInvalidation } from './apiCacheRules';

beforeEach(() => {
  clearApiCache();
});

async function seed(
  paths: string[],
): Promise<Record<string, Mock<() => Promise<unknown>>>> {
  const fetchers: Record<string, Mock<() => Promise<unknown>>> = {};
  for (const p of paths) {
    fetchers[p] = vi.fn(() => Promise.resolve(`data:${p}`));
    await cachedGet(p, fetchers[p]);
  }
  return fetchers;
}

describe('applyMutationInvalidation', () => {
  it('GET не инвалидирует ничего', async () => {
    const f = await seed(['/api/settings']);
    applyMutationInvalidation('GET', '/api/settings', undefined);
    await cachedGet('/api/settings', f['/api/settings']);
    expect(f['/api/settings']).toHaveBeenCalledTimes(1);
  });

  it('POST /api/settings сбрасывает settings и profile (мои схемы/режимы живут в обоих)', async () => {
    const f = await seed(['/api/settings', '/api/profile']);
    applyMutationInvalidation('POST', '/api/settings', '{}');
    await cachedGet('/api/settings', f['/api/settings']);
    await cachedGet('/api/profile', f['/api/profile']);
    expect(f['/api/settings']).toHaveBeenCalledTimes(2);
    expect(f['/api/profile']).toHaveBeenCalledTimes(2);
  });

  it('POST /api/note сбрасывает ТОЛЬКО ключ своей даты', async () => {
    const f = await seed([
      '/api/note?date=2026-08-01',
      '/api/note?date=2026-08-02',
    ]);
    applyMutationInvalidation(
      'POST',
      '/api/note',
      JSON.stringify({ date: '2026-08-01', text: 'x' }),
    );
    await cachedGet(
      '/api/note?date=2026-08-01',
      f['/api/note?date=2026-08-01'],
    );
    await cachedGet(
      '/api/note?date=2026-08-02',
      f['/api/note?date=2026-08-02'],
    );
    expect(f['/api/note?date=2026-08-01']).toHaveBeenCalledTimes(2);
    expect(f['/api/note?date=2026-08-02']).toHaveBeenCalledTimes(1);
  });

  it('DELETE /api/note?date= сбрасывает заметку дня и «Мой путь»', async () => {
    const f = await seed(['/api/note?date=2026-08-01', '/api/journey']);
    applyMutationInvalidation('DELETE', '/api/note', undefined);
    await cachedGet(
      '/api/note?date=2026-08-01',
      f['/api/note?date=2026-08-01'],
    );
    await cachedGet('/api/journey', f['/api/journey']);
    expect(f['/api/note?date=2026-08-01']).toHaveBeenCalledTimes(2);
    expect(f['/api/journey']).toHaveBeenCalledTimes(2);
  });

  it('DELETE /api/practices/:id сбрасывает практики, планы, историю и «Мой путь»', async () => {
    const keys = [
      '/api/practices?needId=safety',
      '/api/plan/pending',
      '/api/plan/7',
      '/api/plans/history?days=30',
      '/api/journey',
    ];
    const f = await seed(keys);
    applyMutationInvalidation('DELETE', '/api/practices/3', undefined);
    for (const k of keys) {
      await cachedGet(k, f[k]);
      expect(f[k]).toHaveBeenCalledTimes(2);
    }
  });

  it('POST /api/practices с известным needId сбрасывает только этот needId', async () => {
    const f = await seed([
      '/api/practices?needId=safety',
      '/api/practices?needId=connection',
    ]);
    applyMutationInvalidation(
      'POST',
      '/api/practices',
      JSON.stringify({ needId: 'safety', text: 'x' }),
    );
    await cachedGet(
      '/api/practices?needId=safety',
      f['/api/practices?needId=safety'],
    );
    await cachedGet(
      '/api/practices?needId=connection',
      f['/api/practices?needId=connection'],
    );
    expect(f['/api/practices?needId=safety']).toHaveBeenCalledTimes(2);
    expect(f['/api/practices?needId=connection']).toHaveBeenCalledTimes(1);
  });

  it('DELETE /api/practices/:id — needId неизвестен, сбрасывает весь ресурс (осознанный префикс)', async () => {
    const f = await seed([
      '/api/practices?needId=safety',
      '/api/practices?needId=connection',
    ]);
    applyMutationInvalidation('DELETE', '/api/practices/42', undefined);
    await cachedGet(
      '/api/practices?needId=safety',
      f['/api/practices?needId=safety'],
    );
    await cachedGet(
      '/api/practices?needId=connection',
      f['/api/practices?needId=connection'],
    );
    expect(f['/api/practices?needId=safety']).toHaveBeenCalledTimes(2);
    expect(f['/api/practices?needId=connection']).toHaveBeenCalledTimes(2);
  });

  it('DELETE /api/user — clearAll, сбрасывает вообще всё', async () => {
    const f = await seed(['/api/settings', '/api/profile', '/api/streak']);
    applyMutationInvalidation('DELETE', '/api/user', undefined);
    for (const p of Object.keys(f)) await cachedGet(p, f[p]);
    for (const p of Object.keys(f)) expect(f[p]).toHaveBeenCalledTimes(2);
  });

  it('PATCH /api/phrase-checks/:id сбрасывает список разборов', async () => {
    const f = await seed(['/api/phrase-checks']);
    applyMutationInvalidation(
      'PATCH',
      '/api/phrase-checks/7',
      JSON.stringify({ rewrite: 'x' }),
    );
    await cachedGet('/api/phrase-checks', f['/api/phrase-checks']);
    expect(f['/api/phrase-checks']).toHaveBeenCalledTimes(2);
  });

  it('POST /api/plan/:id/checkin сбрасывает свой шаг по id и ожидающие, соседний шаг — нет', async () => {
    const f = await seed(['/api/plan/7', '/api/plan/8', '/api/plan/pending']);
    applyMutationInvalidation(
      'POST',
      '/api/plan/7/checkin',
      JSON.stringify({ done: true }),
    );
    for (const p of Object.keys(f)) await cachedGet(p, f[p]);
    expect(f['/api/plan/7']).toHaveBeenCalledTimes(2);
    expect(f['/api/plan/pending']).toHaveBeenCalledTimes(2);
    expect(f['/api/plan/8']).toHaveBeenCalledTimes(1);
  });

  it('DELETE /api/plan/:id сбрасывает свой шаг, ожидающие и историю — соседний шаг нет', async () => {
    const f = await seed([
      '/api/plan/7',
      '/api/plan/8',
      '/api/plan/pending',
      '/api/plans/history?days=30',
    ]);
    applyMutationInvalidation('DELETE', '/api/plan/7', undefined);
    for (const p of Object.keys(f)) await cachedGet(p, f[p]);
    expect(f['/api/plan/7']).toHaveBeenCalledTimes(2);
    expect(f['/api/plan/pending']).toHaveBeenCalledTimes(2);
    expect(f['/api/plans/history?days=30']).toHaveBeenCalledTimes(2);
    expect(f['/api/plan/8']).toHaveBeenCalledTimes(1);
  });

  it('неизвестный роут — ни одна запись не трогается', async () => {
    const f = await seed(['/api/settings']);
    applyMutationInvalidation('POST', '/api/does-not-exist', undefined);
    await cachedGet('/api/settings', f['/api/settings']);
    expect(f['/api/settings']).toHaveBeenCalledTimes(1);
  });
});
