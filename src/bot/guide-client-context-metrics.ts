// «Справочник для клиента» (#1856) — строка блока «Справочник терапевта» в /stats: сколько раз за месяц лист справочника
// открыли из вкладки «Концептуализация» и сколько — найдя клиента по имени в самом справочнике.
import type { PrismaService } from '../prisma/prisma.service';
import type { GUIDE_CLIENT_CONTEXT_FROM } from '../analytics/guide-client-context.constants';

export type GuideClientContextMetrics = Record<
  (typeof GUIDE_CLIENT_CONTEXT_FROM)[number],
  number
>;

/** Строки блока; никто не открывал — пусто, источник без открытий не печатается. Чистая функция. */
export function formatGuideClientContextLines(
  m: GuideClientContextMetrics,
): string[] {
  const parts = [
    m.concept > 0 && `из вкладки «Концептуализация» — ${m.concept}`,
    m.guide_clients > 0 &&
      `по имени клиента из справочника — ${m.guide_clients}`,
  ].filter(Boolean);
  return parts.length > 0
    ? [`Справочник для клиента, открывали: ${parts.join(', ')}`]
    : [];
}

export async function getGuideClientContextMetrics(
  prisma: PrismaService,
): Promise<GuideClientContextMetrics> {
  const createdAt = { gte: new Date(Date.now() - 30 * 86_400_000) };
  const count = (from: string) =>
    prisma.analyticsEvent.count({
      where: {
        name: 'guide_client_context_open',
        createdAt,
        meta: { path: ['from'], equals: from },
      },
    });
  const [concept, guide_clients] = await Promise.all([
    count('concept'),
    count('guide_clients'),
  ]);
  return { concept, guide_clients };
}

/** Блок с дописанной строкой «Справочник для клиента» за 30 дней. */
export async function withGuideClientContextLines(
  prisma: PrismaService,
  block: string,
): Promise<string> {
  const lines = formatGuideClientContextLines(
    await getGuideClientContextMetrics(prisma),
  );
  return [block, ...lines].join('\n');
}
