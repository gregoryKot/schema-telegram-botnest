import { todayStr } from '../../../../../../shared/src/utils/format';
import type { TherapyClientSummary } from '../../../../api';
import type { SheetClock } from './sessionModel';

/** Часы листа сессии: прошедшая сохранённая дата встречи нужна как есть — по ней отмеченное уходит с листа. */
export const sheetClock = (client: TherapyClientSummary | null, notes: SheetClock['notes']): SheetClock =>
  ({ today: todayStr(), nextSession: client?.nextSession ?? null, meetingDays: client?.meetingDays ?? [], notes });
