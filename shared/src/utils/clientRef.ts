// Адрес карточки клиента в кабинете терапевта: /cabinet/<код>. Код (`urlCode` из
// GET /api/therapy/clients) постоянный и переезжает вместе с карточкой.
// За частью клиента может идти вкладка карточки (/cabinet/<код>/tasks):
// здесь она переносится как есть, слаги знает webapp (therapist/clientTabRoute).
import { parseRouteUserId } from './sameId';

/** 8 строчных латинских букв без i, l, o: цифр нет, с числовым id не спутать. */
export const CLIENT_CODE_RE = /^[a-hjkmnp-s]{8}$/;

export interface ClientRefSource {
  urlCode: string;
}

/** /cabinet/<ref> и /cabinet/<ref>/<вкладка>: [1] — ref, [2] — «/вкладка» или нет. */
const CARD_PATH_RE = /^\/cabinet\/([^/]+)(\/[^/]+)?$/;

/** Часть адреса карточки — код. */
export function clientRef(c: { urlCode: string }): string {
  return c.urlCode;
}

/** `:clientId` из адреса → код или числовой id (старые ссылки); мусор и пустое — null. */
export function parseClientRef(raw: string | undefined | null): string | null {
  return raw && CLIENT_CODE_RE.test(raw) ? raw : parseRouteUserId(raw);
}

/** Клиент ли это из адреса: ref — код карточки, сверяется с urlCode. */
export function matchesClientRef(
  c: ClientRefSource,
  ref: string | undefined | null,
): boolean {
  if (!ref) return false;
  return CLIENT_CODE_RE.test(ref) && c.urlCode === ref;
}

/** Клиент по части адреса; не нашёлся — undefined. */
export function findClientByRef<T extends ClientRefSource>(
  clients: readonly T[],
  ref: string | undefined | null,
): T | undefined {
  return clients.find((c) => matchesClientRef(c, ref));
}

/** Адрес карточки клиента с этим кодом. */
export function clientPath(code: string): string {
  return '/cabinet/' + code;
}

/** Открыта ли уже карточка клиента с этим кодом (на любой вкладке). */
export function isClientCardOpen(
  pathname: string,
  code: string,
): boolean {
  return pathname.match(CARD_PATH_RE)?.[1] === code;
}
