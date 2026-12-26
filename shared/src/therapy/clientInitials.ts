// Имя клиента в кабинете терапевта — одна функция подписи и одна функция
// инициалов на «Сегодня», список клиентов, шапку карточки, сайдбар, поиск-палитру
// ⌘K и экспорт концептуализации. Копии по модулям резали имя по-разному
// («АН» вместо «АК») и звали безымянного то «#123», то «ID 123».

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

/** Инициалы для аватара: без имени — «?», а не буквы подписи «Без имени». */
export function clientAvatarInitials(c: ClientNameSource): string {
  return clientInitials(clientOwnName(c) ?? '');
}

const WORD_MARK =
  /[\p{L}\p{N}]|\p{Extended_Pictographic}[\p{Emoji_Modifier}\uFE0F]*(?:\u200D\p{Extended_Pictographic}[\p{Emoji_Modifier}\uFE0F]*)*/u;
/** Первые буквы двух первых слов, заглавными; скобки и тире — не буква («Ира (пятница)» → «ИП», а не «И(»); пусто → «?». */
export function clientInitials(name: string): string {
  const marks = name.split(/\s+/).flatMap((w) => w.match(WORD_MARK) ?? []);
  return marks.slice(0, 2).join('').toUpperCase() || '?';
}
