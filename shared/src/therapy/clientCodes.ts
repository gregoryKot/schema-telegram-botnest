// Т8 (Б): therapy-API адресует клиента кодом карточки (urlCode), а не числовым id. Экраны до
// Т8 (В) держат id; код подставляет API-слой по спискам, где его отдаёт сервер (with*Codes).
import type { UserId } from '../userId';
import { CLIENT_CODE_RE, type ClientRefSource } from '../utils/clientRef';

/** Чьи коды: текущих карточек или бывших клиентов (их ищет FormerClientRefGuard среди завершённых связей). */
export type ClientCodeScope = 'active' | 'ended';

const codes: Record<ClientCodeScope, Map<string, string>> = {
  active: new Map(),
  ended: new Map(),
};

/** Пары «id → код» из ответа; не массив (сбой, старый кэш), строка без кода или не по форме — мимо. */
function remember<T>(
  rows: readonly T[] | null | undefined,
  pick: (row: T) => { id?: UserId | null; code?: string | null },
  scope: ClientCodeScope = 'active',
): void {
  if (!Array.isArray(rows)) return;
  for (const row of rows as readonly T[]) {
    const { id, code } = pick(row);
    if (id != null && code && CLIENT_CODE_RE.test(code))
      codes[scope].set(String(id), code);
  }
}

/** Список клиентов (GET clients, clients/virtual, former-clients): запоминает коды, отдаёт список. */
export function withClientCodes<T extends ClientRefSource>(
  list: T[],
  scope: ClientCodeScope = 'active',
): T[] {
  remember(list, (c) => ({ id: c.telegramId, code: c.urlCode }), scope);
  return list;
}

type CodedRow = { clientId: UserId; urlCode?: string };

/** Ответ concept-index (клиенты и заголовки): запоминает коды строк, отдаёт ответ. */
export function withIndexCodes<
  T extends { clients: CodedRow[]; titles?: CodedRow[] },
>(r: T): T {
  const pick = (c: CodedRow) => ({ id: c.clientId, code: c.urlCode });
  remember(r?.clients, pick);
  remember(r?.titles, pick);
  return r;
}

/** Ответ card-claims: код связи аккаунта, который ввёл код из офлайн-карточки. */
export function withClaimCodes<
  T extends { clientId: UserId; clientUrlCode?: string },
>(list: T[]): T[] {
  remember(list, (c) => ({ id: c.clientId, code: c.clientUrlCode }));
  return list;
}

/**
 * Часть адреса therapy-ручки: код карточки. Уже код — он же; код ещё неизвестен (список не
 * пришёл, старый сервер) — id: сервер принимает и его. Код — из последнего ответа сервера,
 * держится до выхода.
 */
export function clientCode(
  id: UserId,
  scope: ClientCodeScope = 'active',
): string {
  const s = String(id);
  return CLIENT_CODE_RE.test(s) ? s : (codes[scope].get(s) ?? s);
}

/** Тело с `clientId` (задание клиенту): id → код; без клиента — тело как есть. */
export function withClientCodeOf<T extends { clientId?: UserId }>(body: T): T {
  return body.clientId == null
    ? body
    : { ...body, clientId: clientCode(body.clientId) };
}

/** «Да» сверки (cardClaims.ts): код офлайн-карточки `from` переезжает на аккаунт `to`, как на сервере. */
export function adoptClientCode(from: UserId, to: UserId): void {
  const code = codes.active.get(String(from));
  if (code) codes.active.set(String(to), code);
}

/** Выход из аккаунта: коды прежнего терапевта следующему не годятся (у того же id — своя связь). */
export function forgetClientCodes(): void {
  codes.active.clear();
  codes.ended.clear();
}
