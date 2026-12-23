import { api } from '../../api';
import type { Achievement, TherapyRelationInfo } from '../../api';
import type { InsightsData, StreakData } from './profileMeta';
import { buildLevelMap } from './profileModel';

export interface ProfileData {
  streak: StreakData | null;
  achievements: Achievement[] | null;
  insights: InsightsData | null;
  levels: Map<string, number>;
  relation: TherapyRelationInfo | null;
  /** null — не пришло: «—», не ноль. */
  diaryCount: number | null;
  /** Хоть один источник не ответил. */
  failed: boolean;
}

export const NOTHING: ProfileData = {
  streak: null, achievements: null, insights: null, levels: new Map(), relation: null, diaryCount: null, failed: false,
};

/** Сводка профиля: сбой одного источника не теряет остальные. */
export async function loadProfileData(): Promise<ProfileData> {
  const data: ProfileData = { ...NOTHING };
  const results = await Promise.allSettled([
    api.getStreak().then((s) => { data.streak = s; }),
    api.getAchievements().then((a) => { data.achievements = a; }),
    api.getInsights().then((i) => { data.insights = i; }),
    api.history(112).then((h) => { data.levels = buildLevelMap(h); }),
    api.getTherapyRelation().then((r) => { data.relation = r; }),
    api.getDiaryCount().then((r) => { data.diaryCount = r.count; }),
  ]);
  data.failed = results.some((r) => r.status === 'rejected');
  return data;
}
