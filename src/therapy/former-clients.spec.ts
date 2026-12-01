// «Бывший клиент» (former-clients.ts): последняя связь пары — ended/client_left.
import { NotFoundException } from '@nestjs/common';
import {
  assertFormerClient,
  isFormerRelation,
  latestRelation,
  listFormerClients,
} from './former-clients';

const rel = (over: Record<string, unknown>) => ({
  id: 1,
  therapistId: 10n,
  clientId: 1n,
  urlCode: 'abc',
  clientAlias: null,
  status: 'ended',
  endReason: 'client_left',
  createdAt: new Date('2026-01-01'),
  endedAt: new Date('2026-02-01'),
  client: { id: 1n, firstName: 'Анна' },
  ...over,
});

const prismaOf = (rows: ReturnType<typeof rel>[]) =>
  ({
    therapyRelation: {
      findMany: ({
        where,
      }: {
        where: { clientId?: unknown; therapistId: bigint };
      }) =>
        Promise.resolve(
          rows.filter(
            (r) =>
              r.therapistId === where.therapistId &&
              (typeof where.clientId === 'bigint'
                ? r.clientId === where.clientId
                : r.clientId !== null),
          ),
        ),
    },
  }) as never;

describe('isFormerRelation / latestRelation', () => {
  it('ended + client_left — бывший; remove и active — нет', () => {
    expect(isFormerRelation(rel({}))).toBe(true);
    expect(isFormerRelation(rel({ endReason: 'therapist_removed' }))).toBe(
      false,
    );
    expect(isFormerRelation(rel({ status: 'active', endReason: null }))).toBe(
      false,
    );
    expect(isFormerRelation(undefined)).toBe(false);
  });

  it('последняя по createdAt, при равенстве — больший id', () => {
    const a = rel({ id: 1, createdAt: new Date('2026-01-01') });
    const b = rel({ id: 2, createdAt: new Date('2026-03-01') });
    const c = rel({ id: 3, createdAt: new Date('2026-03-01') });
    expect(latestRelation([a, b, c])?.id).toBe(3);
  });
});

describe('listFormerClients / assertFormerClient', () => {
  it('новая связь после ухода — клиент не бывший', async () => {
    const rows = [
      rel({ id: 1 }),
      rel({
        id: 2,
        status: 'active',
        endReason: null,
        createdAt: new Date('2026-03-01'),
      }),
    ];
    expect(await listFormerClients(prismaOf(rows), 10n)).toEqual([]);
    await expect(
      assertFormerClient(prismaOf(rows), 10n, 1n),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('ушёл сам — в списке с датой; чужой терапевт и офлайн-id — 404', async () => {
    const rows = [
      rel({ id: 1 }),
      rel({
        id: 2,
        clientId: 2n,
        endReason: 'therapist_removed',
        client: { id: 2n, firstName: 'Б' },
      }),
    ];
    const list = await listFormerClients(prismaOf(rows), 10n);
    expect(list).toEqual([
      expect.objectContaining({
        telegramId: 1n,
        name: 'Анна',
        endedAt: '2026-02-01T00:00:00.000Z',
      }),
    ]);
    await expect(
      assertFormerClient(prismaOf(rows), 10n, 1n),
    ).resolves.toBeUndefined();
    await expect(
      assertFormerClient(prismaOf(rows), 99n, 1n),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      assertFormerClient(prismaOf(rows), 10n, -5n),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      assertFormerClient(prismaOf(rows), 10n, 2n),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
