import { encrypt } from '../utils/crypto';
import { encryptRecord } from '../utils/crypto-record';
import { caseworkTitles, headingOf, TITLE_MAX } from './casework-titles';
import { MODE_MAP_SCHEMA } from './client-mode-map';

const T = 11n;
type Where = Record<string, unknown> & {
  clientId?: { in: bigint[] };
  userId?: { in: bigint[] };
};

function make() {
  const relations = [
    {
      id: 1,
      therapistId: T,
      clientId: 21n,
      status: 'active',
      urlCode: 'aaaaaaaa',
    },
    {
      id: 5,
      therapistId: T,
      clientId: null,
      status: 'active',
      urlCode: 'eeeeeeee',
    },
    {
      id: 2,
      therapistId: T,
      clientId: 22n,
      status: 'ended',
      urlCode: 'bbbbbbbb',
    },
  ];
  const plans = [
    {
      id: 1,
      therapistId: T,
      clientId: 21n,
      status: 'active',
      text: encrypt('Карающий Критик\nподробности сессии'),
    },
    {
      id: 2,
      therapistId: T,
      clientId: 21n,
      status: 'dropped',
      text: encrypt('Снятый пункт'),
    },
    {
      id: 3,
      therapistId: T,
      clientId: 22n,
      status: 'active',
      text: encrypt('Бывший клиент'),
    },
    {
      id: 4,
      therapistId: 99n,
      clientId: 21n,
      status: 'active',
      text: encrypt('Чужой терапевт'),
    },
  ];
  const tasks = [
    { id: 7, assignedBy: T, userId: -5n, text: encrypt('Дневник схем неделю') },
    {
      id: 8,
      assignedBy: null,
      userId: 21n,
      text: encrypt('Своё задание клиента'),
    },
  ];
  const maps = [
    {
      id: 9,
      therapistId: T,
      clientId: 21n,
      ...encryptRecord(
        { title: 'Карта конфликта', nodes: [], edges: [] },
        MODE_MAP_SCHEMA,
      ),
    },
  ];
  const inIds = (w: Where, v: bigint) =>
    (w.clientId ?? w.userId)!.in.includes(v);
  const prisma = {
    therapyRelation: {
      findMany: jest.fn(
        async ({ where }: { where: { therapistId: bigint; status: string } }) =>
          relations.filter(
            (r) =>
              r.therapistId === where.therapistId && r.status === where.status,
          ),
      ),
    },
    therapyPlanItem: {
      findMany: jest.fn(
        async ({ where }: { where: Where & { therapistId: bigint } }) =>
          plans.filter(
            (p) =>
              p.therapistId === where.therapistId &&
              inIds(where, p.clientId) &&
              p.status !== 'dropped',
          ),
      ),
    },
    userTask: {
      findMany: jest.fn(
        async ({ where }: { where: Where & { assignedBy: bigint } }) =>
          tasks.filter(
            (t) => t.assignedBy === where.assignedBy && inIds(where, t.userId),
          ),
      ),
    },
    modeMap: {
      findMany: jest.fn(
        async ({ where }: { where: Where & { therapistId: bigint } }) =>
          maps.filter(
            (m) =>
              m.therapistId === where.therapistId && inIds(where, m.clientId),
          ),
      ),
    },
  };
  return prisma as never;
}

describe('caseworkTitles', () => {
  it('отдаёт расшифрованные заголовки пунктов, выданных заданий и карт только активных клиентов терапевта', async () => {
    expect(await caseworkTitles(make(), T)).toEqual([
      {
        clientId: '21',
        urlCode: 'aaaaaaaa',
        kind: 'plan',
        id: 1,
        title: 'Карающий Критик',
      },
      {
        clientId: '-5',
        urlCode: 'eeeeeeee',
        kind: 'task',
        id: 7,
        title: 'Дневник схем неделю',
      },
      {
        clientId: '21',
        urlCode: 'aaaaaaaa',
        kind: 'map',
        id: 9,
        title: 'Карта конфликта',
      },
    ]);
  });

  it('у терапевта без клиентов — пусто', async () => {
    expect(await caseworkTitles(make(), 12n)).toEqual([]);
  });

  it('заголовок — первая непустая строка, длинная обрезана', () => {
    expect(headingOf('\n  первая   строка \nвторая')).toBe('первая строка');
    const long = headingOf('а'.repeat(200));
    expect(long.length).toBe(TITLE_MAX);
    expect(long.endsWith('…')).toBe(true);
    expect(headingOf(null)).toBe('');
  });
});
