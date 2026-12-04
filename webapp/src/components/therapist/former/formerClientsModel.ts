import type { FormerClient } from '../../../../../shared/src/apiTypes';
import type { FormerList } from './useFormerClients';
import { fmtDate, fmtDateLong } from '../../../utils/format';
import { moreLabel } from '../../../../../shared/src/utils/moreLabel';

export const formerName = (c: Pick<FormerClient, 'name' | 'clientAlias'>): string => c.clientAlias?.trim() || c.name?.trim() || 'Клиент';

/** «Связь завершилась: 12 нояб.»; у связей до появления колонки даты нет — просто «Связь завершилась». */
export const endedLabel = (endedAt: string | null): string => (endedAt ? `Связь завершилась: ${fmtDate(endedAt.slice(0, 10))}` : 'Связь завершилась');

/** Подпись плитки «Бывшие клиенты»: «Ирина · до 14 ноября», больше одного — «Ирина, Олег · ещё 2». */
export function formerSummary(clients: readonly Pick<FormerClient, 'name' | 'clientAlias' | 'endedAt'>[]): string {
  const [first] = clients;
  if (!first) return '';
  if (clients.length === 1) return first.endedAt ? `${formerName(first)}\u00a0· до ${fmtDateLong(first.endedAt.slice(0, 10))}` : formerName(first);
  const names = clients.slice(0, 2).map(formerName).join(', ');
  return clients.length > 2 ? `${names}\u00a0· ${moreLabel(clients.length - 2)}` : names;
}

/** Плитка «Бывшие клиенты» есть: список с клиентами или сбой (повтор внутри листа); пока грузится — нет. */
export const hasFormerEntry = (list: FormerList): boolean =>
  list.state === 'failed' || (list.state === 'ready' && list.clients.length > 0);
