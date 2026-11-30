// Что из карты режимов клиент не видит (my-mode-maps). Решение владельца то же,
// что для earlyExperience в CLIENT_CONCEPT_HIDDEN (client-concept-view.ts):
// истоки закрыты. Узел `origin` несёт текст детского опыта — уходит целиком.
import type { ModeMap } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { decryptRecord, EncryptSchema } from '../utils/crypto';
import { clientMapAuthors } from './client-map-authors';

/** Типы узлов, которых нет в выдаче клиенту; спек сверяет с CLIENT_CONCEPT_HIDDEN. */
export const CLIENT_HIDDEN_NODE_TYPES: readonly string[] = ['origin'];

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null;

const isHidden = (n: unknown): boolean =>
  isObj(n) &&
  typeof n.type === 'string' &&
  CLIENT_HIDDEN_NODE_TYPES.includes(n.type);

/** Узлы без закрытых типов и рёбра, не касающиеся убранных узлов. */
export function withoutHiddenNodes(nodes: unknown, edges: unknown) {
  if (!Array.isArray(nodes)) return { nodes, edges };
  const gone = new Set(
    nodes.filter(isHidden).map((n) => String((n as Obj).id)),
  );
  return {
    nodes: nodes.filter((n) => !isHidden(n)),
    edges: Array.isArray(edges)
      ? edges.filter(
          (e) =>
            !isObj(e) ||
            !(gone.has(String(e.source)) || gone.has(String(e.target))),
        )
      : edges,
  };
}

/**
 * Карта вида concept открыта клиенту только вместе с концептуализацией
 * («Показать клиенту»). У остальных видов тумблера нет — видны сразу, как было.
 */
export async function conceptMapShown(
  prisma: PrismaService,
  row: Pick<ModeMap, 'kind' | 'therapistId' | 'clientId'>,
): Promise<boolean> {
  if (row.kind !== 'concept') return true;
  const c = await prisma.clientConceptualization.findUnique({
    where: {
      therapistId_clientId: {
        therapistId: row.therapistId,
        clientId: row.clientId,
      },
    },
    select: { sharedWithClientAt: true },
  });
  return !!c?.sharedWithClientAt;
}

/** Строки карт, открытые клиенту. */
export async function onlyShownMaps<
  R extends Pick<ModeMap, 'kind' | 'therapistId' | 'clientId'>,
>(prisma: PrismaService, rows: R[]): Promise<R[]> {
  const shown = await Promise.all(rows.map((r) => conceptMapShown(prisma, r)));
  return rows.filter((_, i) => shown[i]);
}

/** Список карт клиента (без узлов): concept — только открытые ему. */
export async function listClientMaps(
  prisma: PrismaService,
  userId: bigint,
  schema: EncryptSchema,
) {
  const authors = await clientMapAuthors(prisma, userId);
  const rows = await prisma.modeMap.findMany({
    where: { clientId: userId, therapistId: { in: authors } },
    orderBy: { updatedAt: 'desc' },
    select: {
      id: true,
      title: true,
      kind: true,
      updatedAt: true,
      therapistId: true,
      clientId: true,
    },
  });
  return (await onlyShownMaps(prisma, rows)).map(
    ({ therapistId: _t, clientId: _c, ...r }) => decryptRecord(r, schema),
  );
}
