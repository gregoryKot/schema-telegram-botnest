// Агрегат блока «Сверка входа» (/stats) — продолжение блока «Вход по коду»
// (LoginTicketMetricsService.render). События анонимные (userId = null) и
// с входом — фильтра по userId здесь нет. Окно — неделя, как у соседних блоков входа.
// Один запрос по индексу (name, createdAt) и подсчёт в коде: отчёт /stats на
// пороге гейта планов (№28), четыре count читали бы индекс четырежды.
import type { PrismaService } from '../prisma/prisma.service';
import {
  formatLoginConfirm,
  type LoginConfirmMetrics,
} from './login-confirm-metrics.format';

type Row = { name: string; meta: unknown };

/** Строки событий → счётчики; исход не из allow-list не считается. */
export function tallyLoginConfirm(rows: readonly Row[]): LoginConfirmMetrics {
  const m: LoginConfirmMetrics = {
    opened: 0,
    confirmed: 0,
    denied: 0,
    notFound: 0,
  };
  for (const { name, meta } of rows) {
    if (name === 'login_confirm_open') m.opened += 1;
    if (name !== 'login_confirm_result') continue;
    const outcome = (meta as { outcome?: unknown } | null)?.outcome;
    if (outcome === 'confirmed') m.confirmed += 1;
    else if (outcome === 'denied') m.denied += 1;
    else if (outcome === 'notfound') m.notFound += 1;
  }
  return m;
}

export async function loadLoginConfirm(
  prisma: Pick<PrismaService, 'analyticsEvent'>,
): Promise<LoginConfirmMetrics> {
  const rows = await prisma.analyticsEvent.findMany({
    where: {
      name: { in: ['login_confirm_open', 'login_confirm_result'] },
      createdAt: { gte: new Date(Date.now() - 7 * 86_400_000) },
    },
    select: { name: true, meta: true },
  });
  return tallyLoginConfirm(rows);
}

export async function renderLoginConfirm(
  prisma: Pick<PrismaService, 'analyticsEvent'>,
): Promise<string> {
  return formatLoginConfirm(await loadLoginConfirm(prisma));
}
