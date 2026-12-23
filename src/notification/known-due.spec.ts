import { Logger } from '@nestjs/common';
import { createFakeTable } from '../test-support/fake-prisma.spec-helper';
import { NotificationService } from './notification.service';

describe('getDue: тип из БД проверяется по списку', () => {
  it('неизвестный тип — лог, строка снята и в очередь не попала', async () => {
    const error = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    const row = (id: number, type: string) => ({
      id,
      userId: 1n,
      type,
      payload: null,
      sendAt: new Date('2026-01-01T00:00:00Z'),
      sentAt: null,
      cancelledAt: null,
    });
    const table = createFakeTable([row(1, 'reminder'), row(2, 'toString')]);
    const service = new NotificationService({
      scheduledNotification: table,
    } as never);

    const due = await service.getDue();

    expect(due.map((n) => n.id)).toEqual([1]);
    expect(error).toHaveBeenCalledWith(expect.stringContaining('toString'));
    expect((await service.getDue()).map((n) => n.id)).toEqual([1]);
    expect(error).toHaveBeenCalledTimes(1);
    error.mockRestore();
  });
});
