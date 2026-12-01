import {
  DONATION_PII_RETENTION_DAYS,
  DonationRetentionService,
  donationCutoff,
} from './donation-retention.service';

const NOW = new Date('2026-12-01T04:17:00.000Z');

function make(opts: { leader?: boolean; fail?: boolean } = {}) {
  const prisma = {
    donation: {
      updateMany: jest.fn(async () => {
        if (opts.fail) throw new Error('db down');
        return { count: 2 };
      }),
    },
  };
  const cronLeader = { claimRun: jest.fn(async () => opts.leader ?? true) };
  return {
    prisma,
    cronLeader,
    service: new DonationRetentionService(prisma as never, cronLeader as never),
  };
}

describe('DonationRetentionService', () => {
  it('срок — 30 дней', () => {
    expect(DONATION_PII_RETENTION_DAYS).toBe(30);
    expect(donationCutoff(NOW).toISOString()).toBe('2026-11-01T04:17:00.000Z');
  });

  it('оплатил → прошло 30 дн → email и комментарий стёрты, сумма цела', async () => {
    const { prisma, service } = make();
    expect(await service.anonymizeOld(NOW)).toEqual({ anonymized: 2 });
    const arg = (prisma.donation.updateMany.mock.calls[0] as unknown[])[0] as {
      where: { OR: unknown[]; anonymizedAt: null };
      data: Record<string, unknown>;
    };
    expect(arg.where.OR).toEqual([
      { paidAt: { lt: donationCutoff(NOW) } },
      { paidAt: null, createdAt: { lt: donationCutoff(NOW) } },
    ]);
    expect(arg.data).toEqual({
      email: null,
      comment: null,
      userId: null,
      anonymizedAt: NOW,
    });
    expect(arg.data).not.toHaveProperty('amount');
  });

  it('чужой тик: аренда не взята — БД не трогаем', async () => {
    const { prisma, service } = make({ leader: false });
    await service.run();
    expect(prisma.donation.updateMany.mock.calls).toEqual([]);
  });

  it('свой тик: аренда взята — обезличивает', async () => {
    const { prisma, service } = make();
    await service.run();
    expect(prisma.donation.updateMany.mock.calls).toHaveLength(1);
  });

  it('сбой БД не бросает', async () => {
    const { service } = make({ fail: true });
    expect(await service.anonymizeOld(NOW)).toEqual({ anonymized: 0 });
  });
});
