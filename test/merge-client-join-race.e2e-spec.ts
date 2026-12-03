// Гонка слияния S→T с `join` у T: слияние считало активную связь T и
// переносило clientId без блокировки — параллельный захват кода у T давал
// 23505 и откат всего слияния. Теперь обе стороны берут advisory-lock по
// clientId (src/therapy/therapy-client-lock.ts). Лок и уникальный индекс —
// свойства Postgres, поэтому только живая БД (E2E_REAL_DB=1, джоба `migrations`).
import { Prisma } from '@prisma/client';
import { PrismaService } from '../src/prisma/prisma.service';
import { remapRelations } from '../src/auth/merge-relations';
import { lockTherapyClient } from '../src/therapy/therapy-client-lock';
import { claimTherapyInvite } from '../src/therapy/therapy-invite-claim';
import { ALREADY_CONNECTED_ERROR } from '../src/therapy/therapy-invite-conflict';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';

const describeOnRealDb =
  process.env.E2E_REAL_DB === '1' ? describe : describe.skip;

// TH ведёт S; TH2 выдал приглашение, которое забирает T.
const [TH, TH2, S, T] = [1n, 2n, 3n, 4n].map((n) => 770_003_000n + n);
const ALL = [TH, TH2, S, T];
const CODE = 'RACE0001';
const PAUSE_MS = 400;
jest.setTimeout(30_000);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Открытая транзакция: `body`, затем ждёт `release()` и коммитит. */
function holdTx(
  prisma: PrismaService,
  body: (tx: Prisma.TransactionClient) => Promise<unknown>,
) {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  let ready!: () => void;
  const started = new Promise<void>((r) => (ready = r));
  const done = prisma.$transaction(
    async (tx) => {
      await body(tx);
      ready();
      await gate;
    },
    { timeout: 15_000 },
  );
  return { started, done, release };
}

const mergeTx = (prisma: PrismaService) =>
  prisma.$transaction((tx) => remapRelations(tx, S, T), { timeout: 15_000 });

describeOnRealDb('e2e: слияние клиента и параллельный join у target', () => {
  let prisma: PrismaService;

  beforeAll(async () => {
    prisma = new PrismaService();
    await prisma.$connect();
  });
  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, ALL);
    await prisma.$disconnect();
  });
  beforeEach(async () => {
    await cleanupOwnershipFixtures(prisma, ALL);
    for (const id of ALL) await prisma.user.create({ data: { id } });
    await prisma.therapyRelation.create({
      data: {
        code: 'RACE0000',
        therapistId: TH,
        clientId: S,
        status: 'active',
      },
    });
    await prisma.therapyRelation.create({
      data: { code: CODE, therapistId: TH2, clientId: null, status: 'pending' },
    });
  });

  const claimUnder = (tx: Prisma.TransactionClient) =>
    tx.therapyRelation.updateMany({
      where: { code: CODE, status: 'pending', clientId: null },
      data: { clientId: T, status: 'active' },
    });
  const activeOf = (clientId: bigint) =>
    prisma.therapyRelation.findMany({
      where: { clientId, status: 'active' },
      select: { therapistId: true },
    });

  it('join у T идёт первым: слияние ждёт его commit, связь S завершается, слияние не падает', async () => {
    const join = holdTx(prisma, async (tx) => {
      await lockTherapyClient(tx, T);
      await claimUnder(tx);
    });
    await join.started;
    const merge = mergeTx(prisma);
    await sleep(PAUSE_MS);
    join.release();
    await join.done;
    await expect(merge).resolves.toBeUndefined();
    expect(await activeOf(T)).toEqual([{ therapistId: TH2 }]);
    const ended = await prisma.therapyRelation.findFirstOrThrow({
      where: { therapistId: TH, clientId: T },
    });
    expect(ended.status).toBe('ended');
  });

  it('слияние идёт первым: join ждёт и получает «уже подключён к другому терапевту»', async () => {
    const merge = holdTx(prisma, (tx) => remapRelations(tx, S, T));
    await merge.started;
    const join = claimTherapyInvite(prisma, CODE, T);
    await sleep(PAUSE_MS);
    merge.release();
    await merge.done;
    await expect(join).rejects.toThrow(ALREADY_CONNECTED_ERROR);
    expect(await activeOf(T)).toEqual([{ therapistId: TH }]);
  });

  it('контроль: join без лока ломает слияние уникальностью (23505)', async () => {
    const join = holdTx(prisma, claimUnder);
    await join.started;
    const merge = mergeTx(prisma).then(
      () => null,
      (e: unknown) => e,
    );
    await sleep(PAUSE_MS);
    join.release();
    await join.done;
    // Сырой SQL: Prisma отдаёт P2010 с кодом Postgres в тексте.
    expect(String(await merge)).toMatch(/23505/);
  });
});
