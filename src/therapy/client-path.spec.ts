import { clientPathView, findClientPath } from './client-path';
import { encryptRecord } from '../utils/crypto-record';
import { PATH_PHASE_SCHEMA } from './therapy-path.view';
import type { PrismaService } from '../prisma/prisma.service';

const phase = (
  name: string,
  weeks: number | null,
  startedAt: string | null = null,
  endedAt: string | null = null,
) => ({ name, weeks, startedAt, endedAt });

describe('clientPathView — белый список пути для клиента', () => {
  it('идущая фаза, неделя от старта и срок пути', () => {
    const view = clientPathView(
      '2026-11-02',
      [
        phase('Оценка', 4, '2026-11-02', '2026-11-30'),
        phase('Изменения', 24, '2026-11-30'),
      ],
      '2026-12-06',
    );
    expect(view).toEqual({
      phases: ['Оценка', 'Изменения'],
      current: 1,
      week: 5,
      weeks: 28,
    });
  });

  it('до старта недели нет; фаза без срока — срока пути нет; ничего не идёт — -1', () => {
    expect(
      clientPathView(
        '2026-12-10',
        [phase('Оценка', 4), phase('Дальше', null)],
        '2026-12-06',
      ),
    ).toEqual({
      phases: ['Оценка', 'Дальше'],
      current: -1,
      week: null,
      weeks: null,
    });
  });
});

describe('findClientPath — только свой путь и только после «Показать клиенту»', () => {
  const T = 10n;
  const C = 20n;
  function prismaWith(
    shownToClient: boolean,
    therapist = { id: T, role: 'THERAPIST' },
  ) {
    const findUnique = jest
      .fn()
      .mockResolvedValue({ id: 1, startDate: '2026-11-02', shownToClient });
    const row = encryptRecord(
      {
        id: 5,
        name: 'Оценка',
        weeks: 4,
        startedAt: null,
        endedAt: null,
        note: 'тайна',
      },
      PATH_PHASE_SCHEMA,
    );
    const prisma = {
      therapyRelation: {
        findMany: jest.fn().mockResolvedValue([{ therapist }]),
      },
      therapyPath: { findUnique },
      therapyPathPhase: { findMany: jest.fn().mockResolvedValue([row]) },
    } as unknown as PrismaService;
    return { prisma, findUnique };
  }

  it('показ выключен — null', async () => {
    expect(
      await findClientPath(prismaWith(false).prisma, C, '2026-11-03'),
    ).toBeNull();
  });

  it('путь ищется по паре «терапевт из связи — клиент из гварда»', async () => {
    const { prisma, findUnique } = prismaWith(true);
    const view = await findClientPath(prisma, C, '2026-11-03');
    expect(findUnique).toHaveBeenCalledWith({
      where: { therapistId_clientId: { therapistId: T, clientId: C } },
    });
    expect(view).toEqual({
      phases: ['Оценка'],
      current: -1,
      week: 1,
      weeks: 4,
    });
  });

  it('связи с терапевтом нет — null без чтения пути', async () => {
    const { prisma, findUnique } = prismaWith(true, { id: T, role: 'CLIENT' });
    expect(await findClientPath(prisma, C)).toBeNull();
    expect(findUnique).not.toHaveBeenCalled();
  });
});
