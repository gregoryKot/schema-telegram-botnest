// Т8 (В): числовые id собеседника не уходят в ответах therapy-API — пару терапевт–клиент
// ручка знает из адреса (код карточки) и из входа, а Telegram ID клиента терапевту не нужен.

/** Запись без id пары (`therapistId`, `clientId`): заметка, схема случая, карта, отметка. */
export function withoutPairIds<T extends object>(
  row: T,
): Omit<T, 'therapistId' | 'clientId'> {
  const {
    therapistId: _t,
    clientId: _c,
    ...rest
  } = row as T & {
    therapistId?: unknown;
    clientId?: unknown;
  };
  return rest;
}

/** Запись клиента (заметка схемы или режима) без его `userId`: терапевт открыл её по коду карточки. */
export function withoutOwnerId<T extends { userId?: unknown }>(
  row: T,
): Omit<T, 'userId'> {
  const { userId: _u, ...rest } = row;
  return rest;
}
