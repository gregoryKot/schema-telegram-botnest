import { useCallback } from 'react';
import { api } from '../../api';
import { idle, useAsyncData } from '../../hooks/useAsyncData';
import { reportSubscriptionLoadFailure, reportSubscriptionOptionsFailure } from './useSubscriptionCancel';
import type { SubscriptionOption } from './subscribeDiscount';

export type Sub = { status: string; period: string; amount: number; nextChargeAt: string | null };
type SubLoad = { sub: Sub; failed?: never } | { sub?: never; failed: 'wait' | 'our_side' };

/** Тарифы и (по токену управления) своя подписка. Сбой ≠ пусто: отказ отличим от загрузки (правило №14). */
export function useSubscriptionData(token: string | null) {
  const fetchOptions = useCallback(() => api.getSubscriptionOptions().catch((err: unknown) => {
    reportSubscriptionOptionsFailure(err); // сбой ≠ «скоро»
    throw err;
  }), []);
  const { data: options, failed: optsFailed } = useAsyncData<{ enabled: boolean; options: SubscriptionOption[] } | null>(fetchOptions, null);
  const fetchSub = useCallback(() => {
    if (!token) return idle<SubLoad>();
    return api.getSubscriptionByToken(token).then(
      (sub): SubLoad => ({ sub }),
      (err: unknown): SubLoad => ({ failed: reportSubscriptionLoadFailure(err) }),
    );
  }, [token]);
  const { data: loaded } = useAsyncData<SubLoad | null>(fetchSub, null);
  return {
    enabled: options?.enabled ?? null, opts: options?.options ?? [], optsFailed,
    sub: loaded?.sub ?? null, subFailed: loaded?.failed ?? null,
  };
}
