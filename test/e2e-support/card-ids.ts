// Ответы therapy-API без числовых id собеседника (Т8): спеки сверяют карточки с базой по urlCode.
import type { TestApp } from './build-test-app';

type Db = TestApp['prisma'];

/** id клиента по карточкам из ответа: аккаунт — clientId, офлайн — -id связи (как раньше telegramId). */
export async function cardIds(
  prisma: Db,
  cards: readonly { urlCode: string }[],
): Promise<string[]> {
  const rels = await prisma.therapyRelation.findMany({
    where: { urlCode: { in: cards.map((c) => c.urlCode) } },
    select: { id: true, clientId: true },
  });
  return rels.map((r: { id: number; clientId: bigint | null }) =>
    String(r.clientId ?? -BigInt(r.id)),
  );
}

/** Карточка этого клиента в ответе (или undefined). */
export async function cardOf<T extends { urlCode: string }>(
  prisma: Db,
  cards: readonly T[],
  clientId: bigint | number | string,
): Promise<T | undefined> {
  for (const c of cards)
    if ((await cardIds(prisma, [c]))[0] === String(clientId)) return c;
  return undefined;
}

/** Карточки ответа с выведенным из базы `telegramId` (в самом ответе номера нет): для сверок в спеках. */
export async function withIds<T extends { urlCode: string }>(
  prisma: Db,
  cards: readonly T[],
): Promise<(T & { telegramId: number })[]> {
  const ids = await Promise.all(cards.map((c) => cardIds(prisma, [c])));
  return cards.map((c, i) => ({ ...c, telegramId: Number(ids[i][0]) }));
}
