// Б5 #1973: вошедший видит и отменяет свою подписку без ссылки из письма.
import { SubscriptionMineService } from './subscription-mine';

function setup(rows: any[]) {
  const prisma: any = {
    authProvider: { findFirst: jest.fn(async () => null) },
    subscription: {
      findFirst: jest.fn(async () => rows[0] ?? null),
      updateMany: jest.fn(async ({ where, data }: any) => {
        const mine = rows.filter(
          (r) =>
            where.status.in.includes(r.status) &&
            where.OR.some((c: any) => c.userId === r.userId),
        );
        mine.forEach((r) => Object.assign(r, data));
        return { count: mine.length };
      }),
    },
  };
  const svc = new SubscriptionMineService(prisma);
  jest.spyOn((svc as any).logger, 'log').mockImplementation(() => undefined);
  return { svc, prisma, rows };
}

describe('SubscriptionService: своя подписка', () => {
  it('нажал «Отменить» → подписка отменена, списания нет', async () => {
    const { svc, rows } = setup([
      { userId: 7n, status: 'active', nextChargeAt: new Date() },
    ]);
    await svc.cancelMine(7n);
    expect(rows[0]).toMatchObject({ status: 'cancelled', nextChargeAt: null });
  });

  it('чужую подписку не трогает', async () => {
    const { svc, rows } = setup([{ userId: 8n, status: 'active' }]);
    await svc.cancelMine(7n);
    expect(rows[0].status).toBe('active');
  });

  it('findMine отдаёт вид без токена и email', async () => {
    const { svc } = setup([
      {
        userId: 7n,
        status: 'active',
        period: 'month',
        amount: 500,
        nextChargeAt: new Date('2027-01-01T00:00:00Z'),
        email: 'x',
        cancelToken: 't',
      },
    ]);
    expect((await svc.findMine(7n)).subscription).toEqual({
      status: 'active',
      period: 'month',
      amount: 500,
      nextChargeAt: '2027-01-01T00:00:00.000Z',
    });
  });
});
