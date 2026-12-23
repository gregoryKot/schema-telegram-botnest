// Ревью: легаси-пояс (Europe/Kiev) Intl читает, а Postgres без tzdata-legacy
// отвергает — серия обязана посчитаться построчно, а не упасть.
import { readActiveDays } from './active-days';

const failing = (message: string) => ({
  $queryRaw: jest.fn().mockRejectedValue(new Error(message)),
});

describe('readActiveDays', () => {
  it('база не знает пояс → null (читать строками)', async () => {
    const prisma = failing('time zone "Europe/Kiev" not recognized');
    expect(await readActiveDays(prisma, 1n, 'Europe/Kiev')).toBeNull();
  });

  it('прочие ошибки базы не глотаются', async () => {
    const prisma = failing('connection refused');
    await expect(readActiveDays(prisma, 1n, 'Europe/Kiev')).rejects.toThrow(
      'connection refused',
    );
  });

  it('пояс, читаемый базой иначе, в запрос не уходит', async () => {
    const prisma = failing('не должен вызываться');
    expect(await readActiveDays(prisma, 1n, '+03:00')).toBeNull();
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });
});
