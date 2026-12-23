// «Заход» (AppActivity): запись дня и счёт по источнику. Сайт пишет 'app' при
// открытии, бот — 'bot' при действии человека (telegram/bot-activity.middleware.ts).
import type { PrismaService } from '../prisma/prisma.service';
import { localDate } from '../utils/tz';
import { userTimezone } from './user-tz';

export const ACTIVITY_SOURCES = ['app', 'bot'] as const;
export type ActivitySource = (typeof ACTIVITY_SOURCES)[number];

/** Заход за сегодня в поясе человека. Сайт перекрывает бот ('app' — открывал
 * сайт в этот день), бот сайт — нет. */
export async function upsertAppActivity(
  prisma: PrismaService,
  userId: bigint,
  source: ActivitySource,
): Promise<{ tz: string; date: string }> {
  const tz = await userTimezone(prisma, userId);
  const date = localDate(tz);
  await prisma.appActivity.upsert({
    where: { userId_date: { userId, date } },
    create: { userId, date, source },
    update: source === 'app' ? { source } : {},
  });
  return { tz, date };
}

export interface ActiveChannels {
  active: number;
  onlyBot: number;
}

/** Заходившие с дня `from`; «только бот» — ни одного дня с открытием сайта. */
export async function countActiveChannelsSince(
  prisma: PrismaService,
  from: string,
): Promise<ActiveChannels> {
  const [row] = await prisma.$queryRaw<
    Array<{ active: bigint; only_bot: bigint }>
  >`
    SELECT count(*)::bigint AS active,
           count(*) FILTER (WHERE NOT t.has_app)::bigint AS only_bot
    FROM (
      SELECT bool_or("source" = 'app') AS has_app
      FROM "AppActivity"
      WHERE "date" >= ${from}
      GROUP BY "userId"
    ) t`;
  return {
    active: Number(row?.active ?? 0),
    onlyBot: Number(row?.only_bot ?? 0),
  };
}

/** Строка /stats: сколько людей за месяц пользуются только ботом. */
export function formatChannelsLine(c: ActiveChannels): string {
  const share =
    c.active === 0 ? '' : ` (${Math.round((c.onlyBot / c.active) * 100)}%)`;
  return `🤖 Заходили за месяц: ${c.active}, из них только через бота: ${c.onlyBot}${share}`;
}
