// disconnect: терапевту уходящего клиента ставится уведомление client_left;
// сбой уведомления disconnect не валит.
import { TherapyRelationsService } from './therapy-relations.service';
import * as end from './end-client-relations';

function make(schedule: jest.Mock) {
  const prisma = { $transaction: (fn: (tx: unknown) => unknown) => fn({}) };
  return new TherapyRelationsService(
    prisma as never,
    {} as never,
    {
      schedule,
    } as never,
  );
}

describe('TherapyRelationsService.disconnect: уведомление терапевту', () => {
  afterEach(() => jest.restoreAllMocks());

  it('каждому терапевту завершённой активной связи — client_left без payload', async () => {
    jest
      .spyOn(end, 'endClientRelations')
      .mockImplementation((_tx, _s, _r, out) => {
        out?.push(10n, 20n);
        return Promise.resolve(2);
      });
    const schedule = jest.fn().mockResolvedValue(undefined);
    await make(schedule).disconnect(1n);
    expect(schedule.mock.calls.map((c) => [c[0], c[1], c[3]])).toEqual([
      [10n, 'client_left', undefined],
      [20n, 'client_left', undefined],
    ]);
  });

  it('связей не было — ничего не ставится; сбой очереди disconnect не роняет', async () => {
    const spy = jest.spyOn(end, 'endClientRelations');
    spy.mockResolvedValueOnce(0);
    const schedule = jest.fn();
    await make(schedule).disconnect(1n);
    expect(schedule).not.toHaveBeenCalled();
    spy.mockImplementationOnce((_tx, _s, _r, out) => {
      out?.push(10n);
      return Promise.resolve(1);
    });
    schedule.mockRejectedValueOnce(new Error('db down'));
    await expect(make(schedule).disconnect(1n)).resolves.toBeUndefined();
  });
});
