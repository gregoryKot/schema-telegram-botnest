// Тексты логов и срок следующего списания в subscription.charges: по ним
// разбирают платёжный инцидент, поэтому их содержимое проверяется.
import { chargeDue, markChargePaid } from './subscription.charges';
import { SUBSCRIPTION_INVID_BASE } from './subscription.constants';

function makeDeps(period: string, claimed = 1, chargeOk = true) {
  const sub = {
    id: 7,
    userId: null,
    status: 'active',
    period,
    amount: 100,
    firstInvId: 1,
    failedAttempts: 0,
  };
  const prisma: any = {
    subscription: {
      findMany: jest.fn().mockResolvedValue([sub]),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    subscriptionCharge: {
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({ id: 4 }),
      updateMany: jest.fn().mockResolvedValue({ count: chargeOk ? 1 : 0 }),
    },
    $executeRaw: jest.fn().mockResolvedValue(claimed),
  };
  prisma.$transaction = jest.fn(async (fn: any) => fn(prisma));
  const logger = { log: jest.fn(), warn: jest.fn(), error: jest.fn() };
  const robokassa = {
    enabled: true,
    chargeRecurring: jest.fn().mockResolvedValue({ ok: true }),
  };
  const deps: any = {
    prisma,
    robokassa,
    notify: { alertAdmin: jest.fn(), notifyAdminBoth: jest.fn() },
    logger,
    enabled: true,
  };
  return { prisma, logger, robokassa, deps };
}

const logs = (l: { log: jest.Mock }) => l.log.mock.calls.map((c) => c[0]);

describe('chargeDue — логи и срок следующего списания', () => {
  it('year → захват сдвигает nextChargeAt на год, month → на месяц', async () => {
    for (const [period, years] of [
      ['year', 1],
      ['month', 0],
    ] as const) {
      const t = makeDeps(period);
      await chargeDue(t.deps);
      const next: Date = t.prisma.$executeRaw.mock.calls[0][1];
      const diffDays = (next.getTime() - Date.now()) / 86_400_000;
      if (years) expect(diffDays).toBeGreaterThan(360);
      else expect(diffDays).toBeLessThan(32);
    }
  });

  it('запрос принят → лог с InvId и ожиданием вебхука', async () => {
    const t = makeDeps('month');
    await chargeDue(t.deps);
    expect(logs(t.logger)).toContain(
      `Subscription 7: Robokassa приняла запрос на списание (InvId=${SUBSCRIPTION_INVID_BASE + 4}), ждём вебхук`,
    );
  });

  it('списание забрал другой обработчик → лог и пропуск', async () => {
    const t = makeDeps('month', 0);
    await chargeDue(t.deps);
    expect(logs(t.logger)).toContain(
      'Subscription 7: списание уже забрал другой обработчик — пропуск',
    );
    expect(t.robokassa.chargeRecurring).not.toHaveBeenCalled();
  });

  it('сбой уже оплачен вебхуком → лог, сбой не засчитан, без алерта', async () => {
    const t = makeDeps('month', 1, false);
    t.robokassa.chargeRecurring.mockResolvedValue({ ok: false, body: 'x' });
    await chargeDue(t.deps);
    expect(logs(t.logger)).toContain(
      'Subscription 7: charge 4 уже оплачен вебхуком — сбой не засчитан',
    );
    expect(t.deps.notify.alertAdmin).not.toHaveBeenCalled();
  });
});

describe('markChargePaid — лог активации', () => {
  it.each([
    [true, 'ACTIVATED'],
    [false, 'RENEWED'],
  ])('isFirst=%s → «%s» и срок следующего списания', async (isFirst, word) => {
    const t = makeDeps('month');
    t.prisma.subscriptionCharge.findUnique = jest.fn().mockResolvedValue({
      id: 4,
      subscriptionId: 7,
      amount: 100,
      status: 'pending',
      isFirst,
    });
    t.prisma.subscription.findUnique = jest.fn().mockResolvedValue({
      id: 7,
      period: 'month',
      amount: 100,
      email: null,
      telegramId: null,
    });
    await markChargePaid(t.deps, SUBSCRIPTION_INVID_BASE + 4, 100);
    const line = logs(t.logger).find((l) => l.startsWith('Subscription 7 '));
    expect(line).toMatch(
      new RegExp(`^Subscription 7 ${word} → next 20\\d\\d-`),
    );
  });
});
