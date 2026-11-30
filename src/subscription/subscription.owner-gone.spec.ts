// Подписка с сайта (userId, без telegramId) не должна списываться после
// удаления/слияния владельца — защита в глубину поверх удаления по userId.
import type { Logger } from '@nestjs/common';
import { chargeDue } from './subscription.charges';
import { USER_DATA_TABLES } from '../bot/user-data-tables';

function setup(owner: { deletedAt: Date | null } | null) {
  const sub = {
    id: 7,
    userId: 5n,
    status: 'active',
    period: 'month',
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
      create: jest.fn().mockResolvedValue({ id: 1 }),
    },
    user: { findUnique: jest.fn().mockResolvedValue(owner) },
    $executeRaw: jest.fn().mockResolvedValue(1),
  };
  const robokassa = { enabled: true, chargeRecurring: jest.fn() };
  const logger = { log: jest.fn(), warn: jest.fn(), error: jest.fn() };
  const deps = {
    prisma,
    robokassa,
    notify: { alertAdmin: jest.fn() },
    logger: logger as unknown as Logger,
    enabled: true,
  } as never;
  return { prisma, robokassa, logger, deps };
}

describe('chargeDue — владелец подписки', () => {
  it('аккаунта нет → не списывает, лог error, подписка отменена', async () => {
    const t = setup(null);
    await chargeDue(t.deps);
    expect(t.robokassa.chargeRecurring).not.toHaveBeenCalled();
    expect(t.logger.error).toHaveBeenCalled();
    expect(t.prisma.subscription.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { status: 'cancelled', nextChargeAt: null },
      }),
    );
  });

  it('живой владелец → доходит до списания', async () => {
    const t = setup({ deletedAt: null });
    t.robokassa.chargeRecurring.mockResolvedValue({ ok: true });
    await chargeDue(t.deps);
    expect(t.robokassa.chargeRecurring).toHaveBeenCalledWith(
      expect.objectContaining({ previousInvId: 1 }),
    );
  });
});

describe('удаление аккаунта', () => {
  it('подписки по userId чистит реестр USER_DATA_TABLES', () => {
    expect(USER_DATA_TABLES).toContain('subscription');
  });
});
