import { clientMapAuthors } from './client-map-authors';

const T1 = 11n;
// Строки отдаются как findMany с orderBy id desc: свежая первой.
const prismaWith = (rows: object[]) =>
  ({ therapyRelation: { findMany: async () => rows } }) as never;

describe('clientMapAuthors', () => {
  it('терапевт отказался от роли — карты остаются клиенту (история)', async () => {
    const rows = [
      { therapistId: T1, status: 'ended', endReason: 'therapist_resigned' },
    ];
    expect(await clientMapAuthors(prismaWith(rows), 5n)).toEqual([T1]);
  });

  it('Т3: после therapist_resigned клиент сам отключился от того же терапевта — карт нет', async () => {
    const rows = [
      { therapistId: T1, status: 'ended', endReason: 'client_left' },
      { therapistId: T1, status: 'ended', endReason: 'therapist_resigned' },
    ];
    expect(await clientMapAuthors(prismaWith(rows), 5n)).toEqual([]);
  });

  it('активная связь побеждает старую завершённую', async () => {
    const rows = [
      { therapistId: T1, status: 'active', endReason: null },
      { therapistId: T1, status: 'ended', endReason: 'client_left' },
    ];
    expect(await clientMapAuthors(prismaWith(rows), 5n)).toEqual([T1]);
  });
});
