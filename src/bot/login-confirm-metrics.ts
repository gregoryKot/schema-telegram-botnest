// Агрегат блока «Сверка входа» (/stats) — продолжение блока «Вход по коду»
// (LoginTicketMetricsService.render). События шлёт сайт с входом, поэтому
// фильтра userId IS NULL здесь нет. Окно — неделя, как у соседних блоков входа.
import type { PrismaService } from '../prisma/prisma.service';
import type { LoginConfirmOutcome } from '../analytics/login-confirm-events.constants';
import {
  formatLoginConfirm,
  type LoginConfirmMetrics,
} from './login-confirm-metrics.format';

export async function loadLoginConfirm(
  prisma: Pick<PrismaService, 'analyticsEvent'>,
): Promise<LoginConfirmMetrics> {
  const createdAt = { gte: new Date(Date.now() - 7 * 86_400_000) };
  const result = (outcome: LoginConfirmOutcome) =>
    prisma.analyticsEvent.count({
      where: {
        name: 'login_confirm_result',
        createdAt,
        meta: { path: ['outcome'], equals: outcome },
      },
    });
  const [opened, confirmed, denied, notFound] = await Promise.all([
    prisma.analyticsEvent.count({
      where: { name: 'login_confirm_open', createdAt },
    }),
    result('confirmed'),
    result('denied'),
    result('notfound'),
  ]);
  return { opened, confirmed, denied, notFound };
}

export async function renderLoginConfirm(
  prisma: Pick<PrismaService, 'analyticsEvent'>,
): Promise<string> {
  return formatLoginConfirm(await loadLoginConfirm(prisma));
}
