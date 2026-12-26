// Перенос концептуализаций офлайн-карточки на аккаунт (therapy-invite-attach.ts).
// Обе уникальны по паре therapistId+clientId. Две версии одного документа слить
// нельзя: остаётся новее по updatedAt, при равенстве — та, что уже на аккаунте.
import type { Prisma } from '@prisma/client';

interface PairDocs {
  findFirst(args: {
    where: { therapistId: bigint; clientId: bigint };
  }): PromiseLike<{ id: number; updatedAt: Date } | null>;
  update(args: {
    where: { id: number };
    data: { clientId: bigint };
  }): PromiseLike<unknown>;
  delete(args: { where: { id: number } }): PromiseLike<unknown>;
}

export async function moveConceptDocs(
  tx: Prisma.TransactionClient,
  therapistId: bigint,
  from: bigint,
  clientId: bigint,
): Promise<void> {
  const all: PairDocs[] = [tx.clientConceptualization, tx.fullConcept];
  for (const docs of all) {
    const offline = await docs.findFirst({
      where: { therapistId, clientId: from },
    });
    if (!offline) continue;
    const existing = await docs.findFirst({
      where: { therapistId, clientId },
    });
    if (
      existing &&
      offline.updatedAt.getTime() <= existing.updatedAt.getTime()
    ) {
      await docs.delete({ where: { id: offline.id } });
      continue;
    }
    if (existing) await docs.delete({ where: { id: existing.id } });
    await docs.update({ where: { id: offline.id }, data: { clientId } });
  }
}
