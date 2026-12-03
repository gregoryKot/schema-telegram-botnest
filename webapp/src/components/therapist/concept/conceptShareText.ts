// Подписи тумблера «Показать клиенту» (вкладка «Концептуализация»): до
// включения — что увидит клиент, после — с какого дня видит. Одна строка.
import { fmtDate } from '../../../../../shared/src/utils/format';
import { momentDayKey } from '../../../../../shared/src/utils/momentDate';

export const CONCEPT_SHARE_TITLE = 'Показать клиенту';
/** Подпись под тумблером; `sharedAt` — момент показа (ISO) или null. */
export function conceptShareHint(sharedAt: string | null): string {
  if (!sharedAt) return 'Клиент увидит схему случая в «Мой терапевт», без истоков и задач терапии.';
  const day = momentDayKey(sharedAt);
  return `Клиент видит схему случая${day ? ` с ${fmtDate(day)}` : ''}, без истоков и задач терапии.`;
}

/** Строка статуса над вкладками: видит ли клиент (`who` — его имя) схему случая сейчас. */
export function conceptShareStatus(sharedAt: string | null, who = 'Клиент'): string {
  if (!sharedAt) return `${who} не видит схему`;
  const day = momentDayKey(sharedAt);
  return `${who} видит схему${day ? ` с ${fmtDate(day)}` : ''}`;
}

/** Отказ PATCH: положение тумблера прежнее. */
export function conceptShareError(tr: (ty: string, vy: string) => string): string {
  return tr('Не получилось переключить показ. Попробуй ещё раз.', 'Не получилось переключить показ. Попробуйте ещё раз.');
}
