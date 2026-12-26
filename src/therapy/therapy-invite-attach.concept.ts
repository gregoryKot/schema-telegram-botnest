// Перенос концептуализаций офлайн-карточки на аккаунт (therapy-invite-attach.ts).
// Обе уникальны по паре therapistId+clientId: остаётся новее по updatedAt, при
// равенстве — та, что на аккаунте. fullConcept берёт недостающие главы у второй.
import type { Prisma } from '@prisma/client';
import { absorbFullConcept } from './full-concept.absorb';

type Doc = { id: number; updatedAt: Date; data?: unknown };
interface PairDocs {
  findFirst(args: {
    where: { therapistId: bigint; clientId: bigint };
  }): PromiseLike<Doc | null>;
  update(args: { where: { id: number }; data: { clientId: bigint } }): unknown;
  delete(args: { where: { id: number } }): unknown;
}

export async function moveConceptDocs(
  tx: Prisma.TransactionClient,
  therapistId: bigint,
  from: bigint,
  clientId: bigint,
): Promise<void> {
  const full: PairDocs = tx.fullConcept;
  const all: PairDocs[] = [tx.clientConceptualization, full];
  const pair = { therapistId, clientId };
  for (const docs of all) {
    const offline = await docs.findFirst({
      where: { therapistId, clientId: from },
    });
    if (!offline) continue;
    const existing = await docs.findFirst({ where: pair });
    const keep = existing && offline.updatedAt <= existing.updatedAt;
    const [winner, loser] = keep ? [existing, offline] : [offline, existing];
    if (loser && docs === full)
      await absorbFullConcept(tx, winner, loser, pair);
    else if (loser) await docs.delete({ where: { id: loser.id } });
    if (!keep)
      await docs.update({ where: { id: winner.id }, data: { clientId } });
  }
}
