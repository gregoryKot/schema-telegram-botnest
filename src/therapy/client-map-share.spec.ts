// Регрессия аудита 2026-11-29 (В1): карта вида «Концептуализация» уходила
// клиенту мимо тумблера «Показать клиенту», а узел «Опыт детства» — на любой карте.
import { SHOWN_EXPORTS } from '../account/export-shown';
import { PrismaService } from '../prisma/prisma.service';
import { withoutOrigins } from './client-visible-maps';
import { ModeMapsService } from './mode-maps.service';
import { TherapyRelationsService } from './therapy-relations.service';

const T1 = 100n;
const T2 = 200n;
const CLIENT = 555n;
const ORIGIN_TEXT = 'мама уезжала на месяцы';

const NODES = [
  {
    id: 's',
    type: 'schema',
    data: { label: 'Схема Покинутости', note: 'Меня оставят' },
  },
  {
    id: 'o',
    type: 'origin',
    data: { label: 'Как нарушалась потребность', note: ORIGIN_TEXT },
  },
  { id: 'm', type: 'child', data: { label: 'Уязвимый Ребёнок' } },
];
const EDGES = [
  { id: 'e1', source: 'o', target: 's' },
  { id: 'e2', source: 's', target: 'm' },
];

const mkMap = (id: number, kind: string, therapistId = T1) => ({
  id,
  therapistId,
  clientId: CLIENT,
  title: `Карта ${id}`,
  kind,
  nodes: NODES,
  edges: EDGES,
  updatedAt: new Date('2026-11-29T00:00:00Z'),
});

type MapRow = ReturnType<typeof mkMap>;
interface Where {
  clientId: bigint;
  therapistId: { in: bigint[] };
}

/** sharedBy — терапевты, включившие клиенту «Показать клиенту». */
function setup(maps: MapRow[], sharedBy: bigint[] = []) {
  const prisma = {
    modeMap: {
      findUnique: ({ where }: { where: { id: number } }) =>
        Promise.resolve(maps.find((m) => m.id === where.id) ?? null),
      findMany: ({ where }: { where: Where }) =>
        Promise.resolve(
          maps.filter(
            (m) =>
              m.clientId === where.clientId &&
              where.therapistId.in.includes(m.therapistId),
          ),
        ),
    },
    therapyRelation: {
      findMany: () =>
        Promise.resolve(
          [T1, T2].map((therapistId) => ({
            therapistId,
            status: 'active',
            endReason: null,
          })),
        ),
    },
    clientConceptualization: {
      findMany: ({ where }: { where: { clientId: bigint } }) =>
        Promise.resolve(
          where.clientId === CLIENT
            ? sharedBy.map((therapistId) => ({ therapistId }))
            : [],
        ),
    },
  } as unknown as PrismaService;
  const service = new ModeMapsService(prisma, {} as TherapyRelationsService);
  const ids = async () =>
    (await service.listMyModeMaps(CLIENT)).map((m) => m.id);
  const exported = () => SHOWN_EXPORTS.ModeMap(prisma, CLIENT);
  return { service, ids, exported };
}

describe('карта «Концептуализация» и тумблер «Показать клиенту»', () => {
  it('показ выключен → карты нет ни в списке, ни по id, ни в выгрузке; обычная карта видна', async () => {
    const { service, ids, exported } = setup([
      mkMap(1, 'concept'),
      mkMap(2, 'problem'),
    ]);
    expect(await ids()).toEqual([2]);
    await expect(service.getMyModeMap(CLIENT, 1)).rejects.toThrow('Not found');
    expect((await exported()).map((m) => (m as MapRow).id)).toEqual([2]);
  });

  it('показ включён → карта видна в списке, по id и в выгрузке', async () => {
    const { service, ids, exported } = setup([mkMap(1, 'concept')], [T1]);
    expect(await ids()).toEqual([1]);
    await expect(service.getMyModeMap(CLIENT, 1)).resolves.toMatchObject({
      id: 1,
    });
    expect(await exported()).toHaveLength(1);
  });

  it('показ включил другой терапевт → карту первого он не открывает', async () => {
    const { service, ids } = setup(
      [mkMap(1, 'concept'), mkMap(3, 'concept', T2)],
      [T2],
    );
    expect(await ids()).toEqual([3]);
    await expect(service.getMyModeMap(CLIENT, 1)).rejects.toThrow('Not found');
  });

  it('в списке клиента нет id терапевта', async () => {
    const { service } = setup([mkMap(2, 'problem')]);
    const [row] = await service.listMyModeMaps(CLIENT);
    expect(row).not.toHaveProperty('therapistId');
  });
});

describe('узел «Опыт детства» клиенту не уходит', () => {
  it.each(['concept', 'problem'])(
    'карта вида %s: узла, его текста и рёбер к нему нет — в кабинете и в выгрузке',
    async (kind) => {
      const { service, exported } = setup([mkMap(1, kind)], [T1]);
      const map = await service.getMyModeMap(CLIENT, 1);
      expect((map.nodes as { id: string }[]).map((n) => n.id)).toEqual([
        's',
        'm',
      ]);
      expect(map.edges).toEqual([EDGES[1]]);
      for (const out of [map, ...(await exported())]) {
        const wire = JSON.stringify(out, (_k, v: unknown) =>
          typeof v === 'bigint' ? `${v}` : v,
        );
        expect(wire).not.toContain(ORIGIN_TEXT);
        expect(wire).not.toContain('"origin"');
      }
    },
  );
});

describe('withoutOrigins — граничные входы', () => {
  it('узлы не массив (не прочитались) → как есть', () => {
    expect(withoutOrigins(null, EDGES)).toEqual({ nodes: null, edges: EDGES });
  });

  it('ребро без концов и рёбра не массивом не мешают убрать узел', () => {
    const loose = [{ id: 'e0' }, EDGES[0]];
    expect(withoutOrigins(NODES, loose).edges).toEqual([{ id: 'e0' }]);
    expect(withoutOrigins(NODES, null)).toEqual({
      nodes: [NODES[0], NODES[2]],
      edges: null,
    });
  });
});
