import { formatMoment } from '../../../../shared/src/utils/dateText';
import type { Sheet } from '../types';

export type SheetTr = (ty: string, vy: string) => string;

/** Бланк — линия под дату, заполненный — дата записи (своя или сегодняшняя). */
export function day(answers: unknown, at?: string): Sheet['date'] {
  if (!answers) return { kind: 'day' };
  return { kind: 'day', value: formatMoment(at ? new Date(at) : new Date(), { day: 'numeric', month: 'long', year: 'numeric' }) };
}
