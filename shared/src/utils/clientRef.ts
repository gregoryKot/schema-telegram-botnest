// Адрес карточки клиента в кабинете терапевта: /cabinet/<код>. Код (`urlCode` из
// GET /api/therapy/clients) постоянный и переезжает вместе с карточкой. Старые
// числовые ссылки (/cabinet/<id>) открываются, а адрес меняется на код (canonicalClientPath).
// За частью клиента может идти вкладка карточки (/cabinet/<код>/tasks):
// здесь она переносится как есть, слаги знает webapp (therapist/clientTabRoute).
import type { UserId } from '../userId';
import { parseRouteUserId, sameId } from './sameId';

/** 8 строчных латинских букв без i, l, o: цифр нет, с числовым id не спутать. */
export const CLIENT_CODE_RE = /^[a-hjkmnp-s]{8}$/;

export interface ClientRefSource {
  urlCode: string;
  /** Только для переадресации старых числовых ссылок (/cabinet/<id>). */
  telegramId?: UserId;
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

/** Клиент ли это из адреса: код сверяется с urlCode, числовой ref — с id (строкой). */
export function matchesClientRef(
  c: ClientRefSource,
  ref: string | undefined | null,
): boolean {
  if (!ref) return false;
  if (CLIENT_CODE_RE.test(ref)) return c.urlCode === ref;
  return parseRouteUserId(ref) != null && sameId(c.telegramId, ref); // старая числовая ссылка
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

/**
 * Открыта ли уже карточка клиента с этим кодом (на любой вкладке): адрес с
 * кодом или старый числовой его id (его сменит canonicalClientPath).
 */
export function isClientCardOpen(
  pathname: string,
  code: string,
  clients: readonly ClientRefSource[],
): boolean {
  const ref = pathname.match(CARD_PATH_RE)?.[1];
  if (!ref) return false;
  if (ref === code) return true;
  const c = clients.find((x) => x.urlCode === code);
  return c != null && matchesClientRef(c, ref);
}

/**
 * Старый числовой адрес карточки → адрес с кодом и той же вкладкой (для
 * замены без записи в историю). null — менять нечего: уже код, не карточка
 * или клиента нет в списке.
 */
export function canonicalClientPath(
  pathname: string,
  clients: readonly ClientRefSource[],
): string | null {
  const m = pathname.match(CARD_PATH_RE);
  const id = parseRouteUserId(m?.[1]);
  if (id == null) return null;
  const c = clients.find((x) => sameId(x.telegramId, id));
  return c ? clientPath(c.urlCode) + (m?.[2] ?? '') : null;
}
