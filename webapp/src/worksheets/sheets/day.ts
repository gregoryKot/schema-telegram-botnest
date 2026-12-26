import { formatDateString } from '../../../../shared/src/utils/calendarDate';
import { formatMoment } from '../../../../shared/src/utils/dateText';
import type { Sheet } from '../types';

export type SheetTr = (ty: string, vy: string) => string;

const FULL = { day: 'numeric', month: 'long', year: 'numeric' } as const;

/** Бланк — линия под дату, заполненный — дата записи (своя или сегодняшняя). */
export function day(answers: unknown, at?: string): Sheet['date'] {
  if (!answers) return { kind: 'day' };
  return { kind: 'day', value: at ? formatDateString(at, FULL) : formatMoment(new Date(), FULL) };
}
