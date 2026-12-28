// @vitest-environment jsdom
// Карта берёт число моментов с сервера и не удваивает «N раз» на повторе одной ситуации.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor, cleanup } from '@testing-library/react';
import { api } from '../api';
import { useSelfMapData } from './useSelfMapData';

vi.mock('../api', () => ({
  api: {
    getModeDiary: vi.fn(),
    getModeNotes: vi.fn().mockResolvedValue([]),
    getProfile: vi.fn().mockResolvedValue({ ysq: { completedAt: null } }),
    getPhraseChecks: vi.fn().mockResolvedValue([]),
    getSelfAnswers: vi.fn().mockResolvedValue([]),
    getJourney: vi.fn(),
  },
  reportClientError: vi.fn(),
}));
const mock = api as unknown as Record<'getModeDiary' | 'getJourney', ReturnType<typeof vi.fn>>;

const entry = (situation: string, createdAt: string) => ({ modeId: 'lonely_child', situation, createdAt });
const ENTRIES = [
  entry('Ссора с мамой', '2026-12-28T10:05:00Z'),
  entry('Ссора с мамой', '2026-12-28T10:00:00Z'),
  entry('Созвон', '2026-12-28T09:00:00Z'),
];

async function load(counts: Record<string, number>) {
  mock.getModeDiary.mockResolvedValue(ENTRIES);
  mock.getJourney.mockResolvedValue({ counts, items: [] });
  const view = renderHook(() => useSelfMapData());
  await waitFor(() => expect(view.result.current.next).not.toBeNull());
  return view.result.current;
}

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe('useSelfMapData', () => {
  it('число моментов — серверное (весь дневник), а не по последним записям', async () => {
    expect((await load({ selfAnswers: 0, moments: 42 })).next?.caseCount).toBe(42);
  });

  it('повтор той же ситуации не удваивает «N раз»; без серверного числа — свой счёт без повторов', async () => {
    const data = await load({ selfAnswers: 0 });
    expect(data.focus?.forward?.count).toBe(2);
    expect(data.next?.caseCount).toBe(2);
  });
});
