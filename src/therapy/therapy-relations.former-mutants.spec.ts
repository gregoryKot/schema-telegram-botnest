// Шов TherapyRelationsService: доступ к бывшему клиенту, лог сбоя уведомления,
// getClients без overview и с историей вне окна (убитые мутанты mutation-changed).
import { Logger, NotFoundException } from '@nestjs/common';
import { TherapyRelationsService } from './therapy-relations.service';
import * as end from './end-client-relations';

const T = 1n;
const C = 2n;
const rel = (status: string, endReason: string | null) => ({
  id: 1,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  status,
  endReason,
});

function make(rows: unknown[], overviews = new Map(), notifications?: unknown) {
  const prisma = {
    therapyRelation: {
      findMany: jest.fn().mockResolvedValue(rows),
      findFirst: jest.fn().mockResolvedValue(null),
    },
    clientConceptualization: { findMany: jest.fn().mockResolvedValue([]) },
    $transaction: (fn: (tx: unknown) => unknown) => fn({}),
  };
  const overview = {
    getClientOverviews: jest.fn().mockResolvedValue(overviews),
  };
  return new TherapyRelationsService(
    prisma as never,
    overview as never,
    notifications as never,
  );
}

describe('TherapyRelationsService.assertHasClient: former', () => {
  it('бывший клиент (ended/client_left) проходит с former=true', async () => {
    const s = make([rel('ended', 'client_left')]);
    await expect(s.assertHasClient(T, C, true)).resolves.toBeUndefined();
  });

  it('клиент без связи — 404 с former=true', async () => {
    await expect(make([]).assertHasClient(T, C, true)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('без former завершённая связь не пускает', async () => {
    const s = make([rel('ended', 'client_left')]);
    await expect(s.assertHasClient(T, C)).rejects.toThrow('No active relation');
  });
});

describe('TherapyRelationsService.disconnect: логи и без notifications', () => {
  afterEach(() => jest.restoreAllMocks());
  const pushOne = () =>
    jest
      .spyOn(end, 'endClientRelations')
      .mockImplementation((_t, _s, _r, out) => {
        out?.push(10n);
        return Promise.resolve(1);
      });

  it('сбой schedule логируется как client_left notify failed', async () => {
    pushOne();
    const err = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    const schedule = jest.fn().mockRejectedValue(new Error('db down'));
    await make([], new Map(), { schedule }).disconnect(C);
    expect(err).toHaveBeenCalledWith(
      expect.stringContaining('client_left notify failed'),
    );
  });

  it('без notifications не бросает, связь завершена', async () => {
    const spy = pushOne();
    const err = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    await expect(make([]).disconnect(C)).resolves.toBeUndefined();
    expect(spy).toHaveBeenCalledTimes(1);
    // Без сервиса уведомлений ошибки нет: `?.` не даёт TypeError в try/catch.
    expect(err).not.toHaveBeenCalled();
  });
});

describe('TherapyRelationsService.getClients: overview', () => {
  const activeRel = (clientId: bigint) => ({
    id: Number(clientId),
    therapistId: T,
    clientId,
    status: 'active',
    urlCode: 'u',
    clientAlias: null,
    therapistMemo: null,
    createdAt: new Date('2026-09-01T00:00:00Z'),
    therapyStartDate: null,
    nextSession: null,
    meetingDays: [],
    client: { id: clientId, firstName: 'К' },
  });

  it('без overview — streak 0 и 14 null', async () => {
    const [c] = await make([activeRel(C)]).getClients(T);
    expect(c.streak).toBe(0);
    expect(c.recentIndexHistory).toEqual(Array(14).fill(null));
  });

  it('история вне recentDays и неполные оценки не попадают в индекс', async () => {
    const full = { a: 5, b: 5, c: 5, d: 5, e: 5 };
    const recentDays = Array.from(
      { length: 14 },
      (_, i) => `2026-10-${27 - i}`,
    );
    const ov = {
      streak: 3,
      lastDate: '2026-10-27',
      daysSince: 0,
      recentDays,
      history: [
        { date: '2026-10-27', ratings: full },
        { date: '2026-10-26', ratings: { a: 5, b: 5 } },
        { date: '2020-01-01', ratings: full },
      ],
    };
    const [c] = await make(
      [activeRel(C)],
      new Map([[String(C), ov]]),
    ).getClients(T);
    expect(c.streak).toBe(3);
    expect(c.recentIndexHistory[0]).toBe(5);
    expect(c.recentIndexHistory.slice(1)).toEqual(Array(13).fill(null));
  });
});
