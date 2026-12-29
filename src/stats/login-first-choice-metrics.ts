// Блок «Впервые или уже есть записи в Telegram» в /stats (правило №8): сколько раз спросили перед
// созданием аккаунта и что ответили. Пишет сервер (login-first-choice.constants.ts), userId = null.
import type { PrismaService } from '../prisma/prisma.service';
import {
  FIRST_LOGIN_ANSWERS,
  sanitizeFirstChoiceMeta,
  type FirstLoginAnswer,
} from '../analytics/login-first-choice.constants';

export type FirstChoiceMetrics = Record<FirstLoginAnswer, number>;

const TITLE = '🆕 <b>Первый вход на сайт</b> (за неделю)';

/** Текстовый блок для /stats. Чистая функция. */
export function formatFirstChoice(m: FirstChoiceMetrics): string {
  if (m.asked + m.new + m.telegram === 0)
    return `${TITLE}\nЗа неделю новых людей на входе не было.`;
  const silent = Math.max(m.asked - m.new - m.telegram, 0);
  return [
    TITLE,
    `Спросили, впервые ли человек здесь: ${m.asked}`,
    `Ответили «впервые», аккаунт создан: ${m.new}`,
    `Уже пользовались в Telegram, пошли добавлять вход там: ${m.telegram}`,
    ...(silent > 0 ? [`Не ответили: ${silent}`] : []),
  ].join('\n');
}

/** Группы запроса → счётчики; meta не из закрытых списков не считается. */
export function tallyFirstChoice(
  groups: ReadonlyArray<{ meta: unknown; count: number }>,
): FirstChoiceMetrics {
  const m = Object.fromEntries(
    FIRST_LOGIN_ANSWERS.map((a) => [a, 0]),
  ) as FirstChoiceMetrics;
  for (const { meta, count } of groups) {
    const known = sanitizeFirstChoiceMeta(
      (meta ?? {}) as Record<string, unknown>,
    );
    if (known) m[known.answer as FirstLoginAnswer] += count;
  }
  return m;
}

export async function loadFirstChoice(
  prisma: PrismaService,
): Promise<FirstChoiceMetrics> {
  const since7 = new Date(Date.now() - 7 * 86_400_000);
  const groups = await prisma.analyticsEvent.groupBy({
    by: ['meta'],
    where: {
      name: 'login_first_choice',
      userId: null,
      createdAt: { gte: since7 },
    },
    _count: { _all: true },
  });
  return tallyFirstChoice(
    groups.map((g) => ({ meta: g.meta, count: g._count._all })),
  );
}
