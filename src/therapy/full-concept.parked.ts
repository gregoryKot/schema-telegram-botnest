// Отложенная «Полная концептуализация»: проигравший конфликта пары, которого
// нельзя свести (один из документов не читается). Лежит под служебным clientId,
// в интерфейсе не виден и удаляется вместе с клиентом или терапевтом.
const STEP = 2n ** 59n;

export const parkedClientIds = (clientId: bigint): bigint[] =>
  [1n, 2n, 3n, 4n].map((slot) => clientId - slot * STEP);

/** Фильтр clientId: сам клиент и все его отложенные документы. */
export const withParked = (clientId: bigint) => ({
  in: [clientId, ...parkedClientIds(clientId)],
});

/** Всё, что относится к человеку с любой стороны пары. */
export const fullConceptSides = (userId: bigint) => ({
  where: { OR: [{ therapistId: userId }, { clientId: withParked(userId) }] },
});
