import { describe, it, expect, vi } from 'vitest';
import { loadProfileData } from './loadProfileData';

vi.mock('../../api', () => ({
  api: {
    getStreak: vi.fn().mockResolvedValue({ currentStreak: 2, totalDays: 5 }),
    getAchievements: vi.fn().mockResolvedValue([]),
    getInsights: vi.fn().mockRejectedValue(new Error('offline')),
    history: vi.fn().mockResolvedValue([]),
    getTherapyRelation: vi.fn().mockResolvedValue(null),
    getDiaryCount: vi.fn().mockResolvedValue({ count: 3 }),
  },
}));

describe('loadProfileData', () => {
  it('сбой одного источника помечает failed и не теряет остальные', async () => {
    const d = await loadProfileData();
    expect(d.failed).toBe(true);
    expect(d.insights).toBeNull();
    expect(d.streak?.totalDays).toBe(5);
    expect(d.diaryCount).toBe(3);
  });
});
