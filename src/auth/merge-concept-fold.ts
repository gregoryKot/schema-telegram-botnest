import { Prisma } from '@prisma/client';
import {
  buildConceptSnapshot,
  CONCEPT_HISTORY_MAX,
} from '../therapy/concept-history';

// Концептуализация одного клиента у обоих аккаунтов: строка source кладётся в
// history строки target снимком (как «версия до»), а не теряется. Значения
// снимка уже зашифрованы — переносятся как есть.
// Колесо потребностей и карта режимов в снимок истории не входят: пустые у
// target — переезжают в target, иначе — дописываются в снимок source
// (колесо из снимка расшифровывает conceptView, concept-store.ts).
const EXTRA_GROUPS = [['needLinks'], ['modeMapNodes', 'modeMapEdges']] as const;
type ExtraField = (typeof EXTRA_GROUPS)[number][number];

const isEmptyJson = (v: unknown) =>
  v == null || (Array.isArray(v) && v.length === 0);

function splitExtras(
  row: Partial<Record<ExtraField, unknown>>,
  mine: Partial<Record<ExtraField, unknown>>,
) {
  const toTarget: Record<string, unknown> = {};
  const toSnapshot: Record<string, unknown> = {};
  for (const group of EXTRA_GROUPS) {
    if (group.every((f) => isEmptyJson(row[f]))) continue;
    const free = group.every((f) => isEmptyJson(mine[f]));
    for (const f of group) (free ? toTarget : toSnapshot)[f] = row[f];
  }
  return { toTarget, toSnapshot };
}

export async function foldConceptConflicts(
  tx: Prisma.TransactionClient,
  sourceId: bigint,
  targetId: bigint,
): Promise<number> {
  let folded = 0;
  for (const [side, other] of [
    ['therapistId', 'clientId'],
    ['clientId', 'therapistId'],
  ] as const) {
    const rows = await tx.clientConceptualization.findMany({
      where: { [side]: sourceId, NOT: { [other]: targetId } },
    });
    for (const row of rows) {
      const mine = await tx.clientConceptualization.findFirst({
        where: { [side]: targetId, [other]: row[other] },
      });
      if (!mine) continue;
      const hist = Array.isArray(mine.history) ? mine.history : [];
      const { toTarget, toSnapshot } = splitExtras(row, mine);
      const snapshot = {
        ...buildConceptSnapshot(row, new Date().toISOString()),
        ...toSnapshot,
      };
      await tx.clientConceptualization.update({
        where: { id: mine.id },
        data: {
          ...toTarget,
          history: [snapshot, ...hist].slice(0, CONCEPT_HISTORY_MAX) as never,
        },
      });
      folded++;
    }
  }
  return folded;
}
