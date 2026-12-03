// Пульс /broadcast на реальном Postgres: @updatedAt двигается при записи курсора,
// и reaper трогает только прогон, молчащий дольше окна.
import { PrismaService } from '../src/prisma/prisma.service';
import {
  BROADCAST_STALE_MS,
  reapStaleBroadcasts,
} from '../src/telegram/telegram.broadcast-reaper';

const ADMIN = 999_000_000_091n;

describe('reaper /broadcast по пульсу на реальном Postgres', () => {
  let prisma: PrismaService;
  const clean = () =>
    prisma.broadcastRun.deleteMany({ where: { adminId: ADMIN } });

  beforeAll(async () => {
    prisma = new PrismaService();
    await prisma.$connect();
    await clean();
  });

  afterAll(async () => {
    await clean();
    await prisma.$disconnect();
  });

  it('записал курсор → живой; молчит дольше окна → interrupted', async () => {
    const base = {
      adminId: ADMIN,
      text: 'e2e',
      recipients: 2,
      status: 'running',
    };
    const old = new Date(Date.now() - 6 * 3_600_000);
    const live = await prisma.broadcastRun.create({
      data: { ...base, startedAt: old },
    });
    const dead = await prisma.broadcastRun.create({ data: base });
    await prisma.broadcastRun.update({
      where: { id: live.id },
      data: { cursor: 1n },
    });
    // Пульс мёртвого прогона — в прошлом, как после рестарта (сырой SQL: @updatedAt затрёт).
    await prisma.$executeRaw`UPDATE "BroadcastRun" SET "updatedAt" = ${new Date(Date.now() - BROADCAST_STALE_MS - 60_000)} WHERE id = ${dead.id}`;

    expect(await reapStaleBroadcasts(prisma, new Date())).toBe(1);
    const after = await prisma.broadcastRun.findMany({
      where: { adminId: ADMIN },
      select: { id: true, status: true },
    });
    const byId = Object.fromEntries(after.map((r) => [r.id, r.status]));
    expect(byId[live.id]).toBe('running');
    expect(byId[dead.id]).toBe('interrupted');
  });
});
