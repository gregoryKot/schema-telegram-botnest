import type { FormerClient } from '../../../../../shared/src/apiTypes';
import { fmtDate } from '../../../utils/format';

export const formerName = (c: Pick<FormerClient, 'name' | 'clientAlias'>): string => c.clientAlias?.trim() || c.name?.trim() || 'Клиент';

/** «Связь завершилась: 12 нояб.»; у связей до появления колонки даты нет — просто «Связь завершилась». */
export const endedLabel = (endedAt: string | null): string => (endedAt ? `Связь завершилась: ${fmtDate(endedAt.slice(0, 10))}` : 'Связь завершилась');
