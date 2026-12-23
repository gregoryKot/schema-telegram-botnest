// Карта режимов глазами клиента (my-mode-maps/:mapId): оценки колеса — да,
// заметки листа — нет. Белый список, как в client-concept-view.ts.
import type { ModeMap } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { decryptRecord, EncryptSchema } from '../utils/crypto';
import { clientSeesMap } from './client-map-authors';
import { conceptMapShown, withoutHiddenNodes } from './client-map-visibility';
import {
  ConceptNeedLink,
  NEED_PERIODS,
  NeedPeriod,
  readNeedLinks,
} from './concept-need-links';
import { withoutPairIds } from './pair-ids';
import { ModeMapDeniedError } from './therapy-errors';

/** Оценки одной потребности на карте клиента: без заметок листа. */
export interface ClientNeedRating {
  needId: string;
  ratings: Partial<Record<NeedPeriod, number>>;
}

// Поле за полем: новое поле ConceptNeedLink (и `notes`) клиенту само не уйдёт.
export const clientNeedRatings = (
  links: ConceptNeedLink[],
): ClientNeedRating[] =>
  links
    .filter((l) => Object.keys(l.ratings).length > 0)
    .map((l) => ({ needId: l.needId, ratings: { ...l.ratings } }));

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null;

/** Узел-колесо: тот же признак, что на сайте (`!!data.wheel`). */
const isWheelNode = (node: unknown): node is Obj & { data: Obj } =>
  isObj(node) && isObj(node.data) && !!node.data.wheel;

// В узле клиенту нужен только вид колеса. У старых карт там же лежат оценки и
// заметки листа — их отбрасываем вместе с любым чужим ключом.
function wheelView(wheel: unknown): { period?: NeedPeriod; compare?: true } {
  const w = isObj(wheel) ? wheel : {};
  const period = NEED_PERIODS.find((p) => p === w.period);
  return {
    ...(period ? { period } : {}),
    ...(w.compare === true ? { compare: true as const } : {}),
  };
}

export const clientNode = (node: unknown): unknown =>
  isWheelNode(node)
    ? { ...node, data: { ...node.data, wheel: wheelView(node.data.wheel) } }
    : node;

/** Поля ModeMap под encryptRecord — один список для кабинета и выгрузки. */
export const MODE_MAP_SCHEMA: EncryptSchema = {
  strings: ['title'],
  jsonArrays: ['nodes', 'edges'],
};

export async function clientModeMap(
  prisma: PrismaService,
  clientId: bigint,
  mapId: number,
  schema: EncryptSchema,
) {
  const row = await prisma.modeMap.findUnique({ where: { id: mapId } });
  if (
    !row ||
    !(await clientSeesMap(prisma, clientId, row)) ||
    !(await conceptMapShown(prisma, row))
  )
    throw new ModeMapDeniedError();
  return clientModeMapView(prisma, row, schema);
}

export async function clientModeMapView(
  prisma: PrismaService,
  row: ModeMap,
  schema: EncryptSchema,
) {
  const map = decryptRecord(row, schema);
  const { nodes, edges } = withoutHiddenNodes(map.nodes, map.edges);
  const hasWheel = Array.isArray(nodes) && nodes.some(isWheelNode);
  const concept = hasWheel
    ? await prisma.clientConceptualization.findUnique({
        where: {
          therapistId_clientId: {
            therapistId: row.therapistId,
            clientId: row.clientId,
          },
        },
        select: { needLinks: true },
      })
    : null;
  return {
    ...withoutPairIds(map),
    edges,
    nodes: Array.isArray(nodes) ? nodes.map(clientNode) : nodes,
    needRatings: clientNeedRatings(readNeedLinks(concept?.needLinks)),
  };
}
