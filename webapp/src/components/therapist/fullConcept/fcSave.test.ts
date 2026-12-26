import { describe, expect, it, vi } from 'vitest';
import { saveChapters, type FcServer } from './fcSave';
import type { Doc } from './fcTypes';

const view = (data: Doc, version: string) => ({ data, version, unreadable: false });

describe('saveChapters', () => {
  it('по одной изменённой главе, каждая — от версии прошлого ответа', async () => {
    const save = vi.fn<FcServer['saveFullConcept']>()
      .mockResolvedValueOnce(view({ person: { age: '30' } }, 'v1'))
      .mockResolvedValueOnce(view({ person: { age: '30' }, roots: { culture: 'x' } }, 'v2'));
    const server: FcServer = { saveFullConcept: save, getFullConcept: vi.fn() };
    const local: Doc = { person: { age: '30' }, roots: { culture: 'x' } };
    const saved = await saveChapters(server, 'abc', { data: {}, version: null }, () => local, vi.fn(), false);
    expect(save.mock.calls.map((c) => c[1])).toEqual([
      { baseVersion: null, patch: { person: { age: '30' } } },
      { baseVersion: 'v1', patch: { roots: { culture: 'x' } } },
    ]);
    expect(saved.version).toBe('v2');
  });

  it('чужая версия (409): перечитать, свои поля поверх, повторить', async () => {
    const stale = Object.assign(new Error('stale'), { status: 409 });
    const save = vi.fn<FcServer['saveFullConcept']>()
      .mockRejectedValueOnce(stale)
      .mockImplementation((_id, body) => Promise.resolve(view(body.patch, 'v3')));
    const server: FcServer = {
      saveFullConcept: save,
      getFullConcept: vi.fn().mockResolvedValue(view({ person: { work: 'вуз' } }, 'v2')),
    };
    const rebased = vi.fn();
    await saveChapters(server, 'abc', { data: {}, version: 'v1' }, () => ({ person: { age: '31' } }), rebased, false);
    expect(rebased).toHaveBeenCalledWith({ person: { age: '31', work: 'вуз' } });
    expect(save.mock.calls[1][1]).toEqual({ baseVersion: 'v2', patch: { person: { age: '31', work: 'вуз' } } });
  });
});
