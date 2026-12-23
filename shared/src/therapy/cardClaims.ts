import { useCallback, useState } from 'react';
import { useAsyncData } from '../hooks/useAsyncData';

// Сверка «Это тот же человек?»: код приглашения офлайн-карточки мог ввести кто угодно,
// поэтому аккаунт подключается без её записей, а терапевт отвечает плашкой над списком. «Да» — задания, заметки, карты режимов и концептуализация
// карточки переезжают на аккаунт; «Нет» — карточка остаётся офлайн.
// Сервер — src/therapy/therapy-invite-card-claim.ts.
export interface CardClaim {
  /** Код карточки этого аккаунта: ключ и адрес `card-claims/:clientId`. */
  clientUrlCode: string;
  /** Как терапевт видит этот аккаунт в списке; null — без имени. */
  clientName: string | null;
  /** Id офлайн-карточки (в списке клиентов — её offline-строка). */
  cardId: number;
  cardName: string | null;
}

export interface CardClaimsApi {
  getCardClaims: () => Promise<CardClaim[]>;
  resolveCardClaim: (
    clientUrlCode: string,
    cardId: number,
    accept: boolean,
  ) => Promise<unknown>;
}

/** Ключ плашки: один аккаунт и одна карточка. */
export const cardClaimKey = (c: CardClaim): string =>
  `${c.clientUrlCode}:${c.cardId}`;

/**
 * Какие плашки остаются после ответа. «Да» сливает карточку — сервер снимает
 * её сверки и с других аккаунтов, поэтому уходят все плашки этой карточки;
 * «Нет» — только отвеченная.
 */
export function afterResolve(
  claims: CardClaim[],
  answered: CardClaim,
  accept: boolean,
): CardClaim[] {
  return claims.filter((c) =>
    accept
      ? c.cardId !== answered.cardId
      : !(
          c.cardId === answered.cardId &&
          c.clientUrlCode === answered.clientUrlCode
        ),
  );
}

/**
 * `claims`: undefined — грузится, null — не загрузилось, массив — сверки; `busy`/`failed` — ключ
 * плашки. `onMerged` — после «Да» меняется список клиентов.
 */
export function useCardClaims(api: CardClaimsApi, onMerged?: () => void) {
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  const load = useCallback(
    () => Promise.resolve().then(() => api.getCardClaims()),
    [api],
  );
  const {
    data,
    failed: loadFailed,
    setData: setClaims,
    reload,
  } = useAsyncData<CardClaim[] | undefined>(load, undefined);
  const claims = loadFailed ? null : data;

  const resolve = async (claim: CardClaim, accept: boolean) => {
    setBusy(cardClaimKey(claim));
    setFailed(null);
    try {
      await api.resolveCardClaim(claim.clientUrlCode, claim.cardId, accept);
      setClaims((cur) => cur && afterResolve(cur, claim, accept));
      if (accept) onMerged?.();
    } catch {
      setFailed(cardClaimKey(claim));
      void reload();
    } finally {
      setBusy(null);
    }
  };

  return { claims, resolve, busy, failed };
}

export type CardClaims = ReturnType<typeof useCardClaims>;
