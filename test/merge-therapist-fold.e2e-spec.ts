// Аудит 2026-11-29, Т6: слияние терапевта — задания «от себя», заявка терапевта,
// концептуализация и «Путь» при конфликте ключа. Было: неудаляемые задания от
// себя, роль снималась «отклонено» по pending-заявке, записи source удалялись
// молча. Стало: метка снята, одобренная заявка побеждает, записи сохранены.
// Живой Postgres (E2E_REAL_DB=1, джоба `migrations`): merge — сырой SQL.
import { INestApplication } from '@nestjs/common';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';
import { MergeService } from '../src/auth/merge.service';
import { FULL_CONCEPT_SCHEMA } from '../src/therapy/full-concept.fold';
import { decryptRecord } from '../src/utils/crypto';

const REAL_DB = process.env.E2E_REAL_DB === '1';
const describeOnRealDb = REAL_DB ? describe : describe.skip;

const [S, X] = [1n, 2n].map((n) => 770_003_000n + n);
const T = 1_000_000_000_000_903n;
const ALL = [S, T, X];
jest.setTimeout(60_000);

describeOnRealDb('e2e: слияние терапевта не теряет записи (Т6)', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];

  beforeAll(async () => {
    const built = await buildTestApp();
    app = built.app;
    prisma = built.prisma;
  });
  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, ALL);
    await app.close();
  });
  beforeEach(async () => {
    await cleanupOwnershipFixtures(prisma, ALL);
    for (const id of ALL) await prisma.user.create({ data: { id } });
  });
  const merge = () => app.get(MergeService).merge(S, T);

  it('задание терапевта своему клиенту после слияния — личное, не «от себя»', async () => {
    await prisma.userTask.create({
      data: { userId: T, assignedBy: S, type: 'custom', text: 'x' },
    });
    await merge();
    const rows = await prisma.userTask.findMany({ where: { userId: T } });
    expect(rows).toHaveLength(1);
    expect(rows[0].assignedBy).toBeNull();
  });

  it('одобренная заявка source побеждает pending у target', async () => {
    const base = { fullName: 'a', qualification: 'b', contacts: 'c' };
    await prisma.therapistRequest.create({
      data: { userId: S, status: 'approved', ...base },
    });
    await prisma.therapistRequest.create({
      data: { userId: T, status: 'pending', ...base },
    });
    await merge();
    const rows = await prisma.therapistRequest.findMany({
      where: { userId: { in: ALL } },
    });
    expect(rows.map((r) => [r.userId, r.status])).toEqual([[T, 'approved']]);
  });

  it('концептуализация и «Путь» по одному клиенту у обоих: проигравшая запись сохранена', async () => {
    await prisma.clientConceptualization.create({
      data: { therapistId: S, clientId: X, goals: 'от source' },
    });
    await prisma.clientConceptualization.create({
      data: { therapistId: T, clientId: X, goals: 'от target' },
    });
    const mk = (therapistId: bigint, name: string) =>
      prisma.therapyPath.create({
        data: {
          therapistId,
          clientId: X,
          startDate: '2026-01-01',
          phases: { create: [{ name, position: 0 }] },
        },
      });
    await mk(S, 'этап source');
    await mk(T, 'этап target');
    await merge();

    const concept = await prisma.clientConceptualization.findMany({
      where: { therapistId: T, clientId: X },
    });
    expect(concept).toHaveLength(1);
    expect(concept[0].goals).toBe('от target');
    expect(JSON.stringify(concept[0].history)).toContain('от source');

    const paths = await prisma.therapyPath.findMany({
      where: { therapistId: T, clientId: X },
      include: { phases: { orderBy: { position: 'asc' } } },
    });
    expect(paths).toHaveLength(1);
    expect(paths[0].phases.map((p) => p.name)).toEqual([
      'этап target',
      'этап source',
    ]);
  });
  it('колесо и карта режимов source при конфликте пары не теряются', async () => {
    const wheel = [{ needId: 'attachment', ratings: { now: 3 }, notes: {} }];
    const nodes = [{ id: 'n-src' }];
    await prisma.clientConceptualization.create({
      data: {
        therapistId: S,
        clientId: X,
        needLinks: wheel,
        modeMapNodes: nodes,
      },
    });
    await prisma.clientConceptualization.create({
      data: { therapistId: T, clientId: X, modeMapNodes: [{ id: 'n-tgt' }] },
    });
    await merge();

    const [row] = await prisma.clientConceptualization.findMany({
      where: { therapistId: T, clientId: X },
    });
    expect(row.needLinks).toEqual(wheel); // у target колеса не было — переехало
    expect(row.modeMapNodes).toEqual([{ id: 'n-tgt' }]);
    expect(
      (row.history as { modeMapNodes?: unknown }[])[0].modeMapNodes,
    ).toEqual(nodes);
  });

  it('полная концептуализация переезжает; при конфликте пары глава target цела', async () => {
    const data = (age: string) => ({ person: { age } });
    await prisma.fullConcept.createMany({
      data: [
        {
          therapistId: S,
          clientId: X,
          data: { ...data('source'), roots: { childhood: 'из source' } },
        },
        { therapistId: T, clientId: X, data: data('target') },
        { therapistId: S, clientId: -5n, data: data('офлайн') },
      ],
    });
    await merge();

    const rows = await prisma.fullConcept.findMany({
      where: { therapistId: { in: ALL } },
      orderBy: { clientId: 'asc' },
    });
    const read = (value: unknown) =>
      decryptRecord({ data: value }, FULL_CONCEPT_SCHEMA).data;
    expect(rows.map((r) => [r.therapistId, r.clientId, read(r.data)])).toEqual([
      [T, -5n, data('офлайн')],
      [T, X, { ...data('target'), roots: { childhood: 'из source' } }],
    ]);
  });
});
