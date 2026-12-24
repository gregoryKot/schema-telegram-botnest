// Разрез событий по полям meta (src/stats/meta-breakdown.ts) на живом Postgres:
// `->>` отдаёт текст, и число/булево обязаны найтись по String(v) — мок
// $queryRaw этого не видит (правило №18). Сохранил → нашёл.
import { PrismaService } from '../src/prisma/prisma.service';
import { metaBreakdown } from '../src/stats/meta-breakdown';

const NAME = 'e2e_meta_breakdown';

describe('metaBreakdown на реальном Postgres', () => {
  let prisma: PrismaService;
  const cleanup = () =>
    prisma.analyticsEvent.deleteMany({ where: { name: NAME } });

  beforeAll(async () => {
    prisma = new PrismaService();
    await prisma.$connect();
    await cleanup();
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it('считает пары строка/число/булево и одно поле суммой по второму', async () => {
    const since = new Date(Date.now() - 60_000);
    await prisma.analyticsEvent.createMany({
      data: [
        { name: NAME, meta: { action: 'skip', step: 1, detailed: true } },
        { name: NAME, meta: { action: 'skip', step: 1, detailed: false } },
        { name: NAME, meta: { action: 'skip', step: 2 } },
        { name: NAME, meta: { action: 'done' } },
        {
          name: NAME,
          meta: { action: 'skip', step: 3 },
          createdAt: new Date(Date.now() - 86_400_000),
        },
      ],
    });
    const byStep = await metaBreakdown(prisma, NAME, since, 'action', 'step');
    expect(byStep('skip', 1)).toBe(2);
    expect(byStep('skip', 2)).toBe(1);
    expect(byStep('skip', 3)).toBe(0);
    expect(byStep('skip')).toBe(3);
    expect(byStep('done')).toBe(1);
    const byFlag = await metaBreakdown(prisma, NAME, since, 'detailed');
    expect(byFlag(true)).toBe(1);
    expect(byFlag(false)).toBe(1);
  });
});
