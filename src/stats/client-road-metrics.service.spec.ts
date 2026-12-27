// Обвязка вокруг запроса: кого исключаем и кого считаем доступным. Сам SQL
// доказывает живой спек test/raw-sql-live-client-road.e2e-spec.ts (№18).
import { ClientRoadMetricsService } from './client-road-metrics.service';

const audience = [
  { id: 1n, notifyEnabled: true, notifyReminderEnabled: true },
  { id: 2n, notifyEnabled: true, notifyReminderEnabled: false },
  { id: 3n, notifyEnabled: false, notifyReminderEnabled: true },
];

const build = (rows: unknown[]) => {
  const findMany = jest.fn(({ select }: { select: object }) =>
    Promise.resolve('notifyEnabled' in select ? audience : [{ id: 7n }]),
  );
  const $queryRaw = jest.fn((_sql: unknown, ..._params: unknown[]) =>
    Promise.resolve(rows),
  );
  const prisma = {
    user: { findMany },
    // Аккаунт владельца слит: его номер отличается от ADMIN_ID.
    authProvider: { findUnique: jest.fn().mockResolvedValue({ userId: 99n }) },
    $queryRaw,
  };
  return { service: new ClientRoadMetricsService(prisma as never), $queryRaw };
};

describe('ClientRoadMetricsService', () => {
  const saved = process.env.ADMIN_ID;
  afterEach(() => {
    if (saved === undefined) delete process.env.ADMIN_ID;
    else process.env.ADMIN_ID = saved;
  });

  it('исключает терапевтов и слитый аккаунт владельца; выключенные напоминания — отдельно', async () => {
    process.env.ADMIN_ID = '42';
    const { service, $queryRaw } = build([{ people: 5n, case2: 1n }]);
    const m = await service.getMetrics();
    const [reach, reminded, skip] = $queryRaw.mock.calls[0].slice(1);
    expect(reach).toEqual([1n, 2n, 3n]);
    expect(reminded).toEqual([1n]);
    expect(skip).toEqual([7n, 99n]);
    expect(m).toMatchObject({ people: 5, case2: 1, tracker1: 0 });
  });

  it('без ADMIN_ID и с пустым ответом базы — нули и честная строка', async () => {
    delete process.env.ADMIN_ID;
    const { service, $queryRaw } = build([]);
    expect(await service.render()).toContain('Пока никто');
    expect($queryRaw.mock.calls[0][3]).toEqual([7n]);
  });
});
