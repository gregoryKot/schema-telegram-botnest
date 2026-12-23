// Пути входа в приложение (профиль, серия, достижения, инсайты, задания, «Мой
// путь», дневники) — вне scenarios.ts по правилу №10. Синтетика — seed-entry.ts.
import { BotAnalyticsService } from '../../src/bot/bot.analytics.service';
import { DiaryService } from '../../src/bot/diary.service';
import { JourneyService } from '../../src/bot/journey.service';
import { PairsService } from '../../src/bot/pairs.service';
import { ProfileService } from '../../src/bot/profile.service';
import { PERF_ID_BASE } from './seed-profile';
import { NotificationService } from '../../src/notification/notification.service';
import { TherapyTasksService } from '../../src/therapy/therapy-tasks.service';
import type { Scenario } from './scenarios';

// Активнее всех в дневниках, заданиях, практиках и парах (перекос pick()).
const diaryUserId = BigInt(PERF_ID_BASE + 1);

/** Ловит синтетику, на которой код ушёл бы короткой веткой. */
function need(ok: boolean, what: string): void {
  if (!ok) throw new Error(what);
}

export const ENTRY_SCENARIOS: Scenario[] = [
  {
    name: 'entry-profile',
    title: 'Профиль при входе (GET /api/profile)',
    run: async ({ prisma }) => {
      const profile = await new ProfileService(
        prisma,
        new BotAnalyticsService(prisma),
      ).getProfile(diaryUserId);
      need(!!profile.lastActivity.schemaDiary, 'entry-profile: нет дневника');
      return profile;
    },
  },
  {
    name: 'entry-streak',
    title: 'Серия (GET /api/streak)',
    run: async ({ prisma, heavyUserId }) => {
      const data = await new BotAnalyticsService(prisma).getStreakData(
        heavyUserId,
      );
      need(data.totalDays >= 100, 'entry-streak: нет истории');
      return data;
    },
  },
  {
    name: 'entry-achievements',
    title: 'Достижения (GET /api/achievements)',
    run: async ({ prisma }) => {
      const [achievements, pairs] = await Promise.all([
        new BotAnalyticsService(prisma).getAchievements(diaryUserId),
        new PairsService(prisma).getUserPairs(diaryUserId),
      ]);
      need(pairs.length > 0, 'entry-achievements: нет пар');
      return achievements;
    },
  },
  {
    name: 'entry-insights',
    title: 'Инсайты (GET /api/insights)',
    run: async ({ prisma, heavyUserId }) => {
      const analytics = new BotAnalyticsService(prisma);
      const [weekly, dow, streak] = await Promise.all([
        analytics.getWeeklyStats(heavyUserId),
        analytics.getDayOfWeekExtremes(heavyUserId),
        analytics.getStreakData(heavyUserId),
      ]);
      need(streak.totalDays >= 100, 'entry-insights: нет истории');
      return [weekly, dow];
    },
  },
  {
    name: 'entry-tasks',
    title: 'Свои задания (GET /api/therapy/tasks)',
    run: async ({ prisma }) => {
      const tasks = await new TherapyTasksService(
        prisma,
        new NotificationService(prisma),
      ).getTasks(diaryUserId);
      need(tasks.length > 0, 'entry-tasks: нет открытых заданий');
      return tasks;
    },
  },
  {
    name: 'entry-journey',
    title: 'Мой путь (GET /api/journey)',
    run: async ({ prisma }) => {
      const { counts } = await new JourneyService(prisma).getJourney(
        diaryUserId,
      );
      need(
        counts.schemaDiary > 500 && counts.notes > 0 && counts.schemaNotes > 0,
        'entry-journey: мало записей',
      );
      return counts;
    },
  },
  {
    name: 'entry-diary',
    title: 'Дневники: списки и следующая страница (GET /api/diary/*)',
    run: async ({ prisma }) => {
      const diary = new DiaryService(prisma);
      const [schema, mode, gratitude] = await Promise.all([
        diary.getSchemaDiaryEntries(diaryUserId),
        diary.getModeDiaryEntries(diaryUserId),
        diary.getGratitudeDiaryEntries(diaryUserId),
      ]);
      need(
        schema.length === 30 && mode.length === 30 && gratitude.length > 0,
        'entry-diary: мало записей',
      );
      const pages = await Promise.all([
        diary.getDiaryPage(diaryUserId, 'schema', schema[29].id),
        diary.getDiaryPage(diaryUserId, 'mode', mode[29].id),
        diary.getDiaryPage(
          diaryUserId,
          'gratitude',
          gratitude[gratitude.length - 1].id,
        ),
      ]);
      return pages;
    },
  },
];
