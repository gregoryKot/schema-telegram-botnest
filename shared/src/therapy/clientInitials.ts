// Имя клиента в кабинете терапевта — одна функция подписи
// на «Сегодня», список клиентов, шапку карточки, сайдбар, поиск-палитру
// ⌘K и экспорт концептуализации: копии звали безымянного то «#123», то «ID 123».

/** Что нужно от клиента для подписи: псевдоним терапевта, имя из аккаунта, код. */
export interface ClientNameSource {
  clientAlias?: string | null;
  name?: string | null;
  urlCode: string;
}

/** Подпись клиента, у которого нет ни псевдонима, ни имени. */
export const UNNAMED_CLIENT = 'Без имени';

export const clientOwnName = (c: ClientNameSource): string | null =>
  c.clientAlias?.trim() || c.name?.trim() || null;

/** Псевдоним → имя → «Без имени · код». Код различает двух безымянных. */
export function clientDisplayName(c: ClientNameSource): string {
  return clientOwnName(c) ?? `${UNNAMED_CLIENT} · ${c.urlCode}`;
}
