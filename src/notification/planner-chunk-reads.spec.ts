// Пакетные чтения обхода: один запрос на пачку, а при сбое пакета человека
// читают по одному. Совпадение с поштучным путём на живой базе —
// test/midnight-planner-batch.e2e-spec.ts.
import { Logger } from '@nestjs/common';
import { chunkReads } from './planner-chunk-reads';
import { NotificationPlannerService } from './notification.planner.service';

const users = [1n, 2n].map((id) => ({
  id,
  notifyTimezone: 'Europe/Moscow',
  notifyLocalHour: 20,
}));

function make(findMany: jest.Mock) {
  const prisma = { practicePlan: { findMany } };
  const alone = { hasMissedPlans: jest.fn().mockResolvedValue(true) };
  const reads = chunkReads(
    prisma as never,
    users,
    new Date('2026-11-05T00:05:00Z'),
    alone as never,
  );
  return { reads, alone };
}

describe('chunkReads', () => {
  afterEach(() => jest.restoreAllMocks());

  it('набор читается один раз на пачку', async () => {
    const findMany = jest
      .fn()
      .mockResolvedValue([{ userId: 1n, scheduledDate: '2026-11-04' }]);
    const { reads, alone } = make(findMany);
    await expect(reads.hasMissedPlans(1n, '2026-11-04')).resolves.toBe(true);
    await expect(reads.hasMissedPlans(2n, '2026-11-04')).resolves.toBe(false);
    expect(findMany).toHaveBeenCalledTimes(1);
    expect(alone.hasMissedPlans).not.toHaveBeenCalled();
  });

  it('пакет не прочитался — каждого читают по одному', async () => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const findMany = jest.fn().mockRejectedValue(new Error('timeout'));
    const { reads, alone } = make(findMany);
    await expect(reads.hasMissedPlans(1n, '2026-11-04')).resolves.toBe(true);
    await expect(reads.hasMissedPlans(2n, '2026-11-04')).resolves.toBe(true);
    expect(alone.hasMissedPlans).toHaveBeenCalledTimes(2);
    expect(findMany).toHaveBeenCalledTimes(1);
  });
});

describe('снимок о последнем заполнении устарел', () => {
  it('перед сообщением о перерыве день перечитывается по человеку', async () => {
    const notifications = { swapReminder: jest.fn() };
    const analytics = {
      getDaysSinceLastFill: jest.fn().mockResolvedValue(0),
    };
    const planner = new NotificationPlannerService(
      notifications as never,
      {
        claimPlanDay: async () => true,
        expirePauseIfDue: async () => 'none',
        evaluate: async () => ({ remindToday: false }),
      } as never,
      {} as never,
      analytics as never,
      {} as never,
    );
    const reads = {
      daysSinceLastFill: async () => 3,
      hasMissedPlans: async () => false,
    };
    await planner.planDay(
      { ...users[0], notifyFrequency: 0 } as never,
      new Date('2026-11-05T00:05:00Z'),
      reads as never,
    );
    expect(analytics.getDaysSinceLastFill).toHaveBeenCalledWith(
      1n,
      'Europe/Moscow',
    );
    expect(notifications.swapReminder).not.toHaveBeenCalled();
  });
});
