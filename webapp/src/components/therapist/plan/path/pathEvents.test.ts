import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../../../../api';
import { withPathEvents } from './pathEvents';

const core = (ok: boolean) => ({
  path: null,
  create: vi.fn(() => Promise.resolve(ok)),
  patchPhase: vi.fn(),
  shiftPhase: vi.fn(),
  advance: vi.fn(),
  reopen: vi.fn(),
});

describe('withPathEvents.create', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('свой шаблон: путь создан и шаблон использован', async () => {
    const track = vi.spyOn(api, 'trackEvent').mockImplementation(() => undefined);
    await withPathEvents(core(true)).create('2026-12-01', null, [], 7);
    expect(track.mock.calls.map((c) => c[0])).toEqual(['therapy_path_created', 'therapy_path_template_used']);
  });

  it('встроенный шаблон — без «использован»; неуспех — без событий', async () => {
    const track = vi.spyOn(api, 'trackEvent').mockImplementation(() => undefined);
    await withPathEvents(core(true)).create('2026-12-01', 'general', []);
    await withPathEvents(core(false)).create('2026-12-01', null, [], 7);
    expect(track.mock.calls.map((c) => c[0])).toEqual(['therapy_path_created']);
  });
});
