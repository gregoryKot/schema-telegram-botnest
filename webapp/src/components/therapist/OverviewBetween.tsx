import { fmtIndex } from '../../../../shared/src/needs/dayIndex';
import { OverviewSheet } from './OverviewSheet';
import { OverviewEntryRows } from './ClientOverviewParts';
import { diaryPreview } from './clientOverviewModel';
import type { ClientDetail } from './clientSheetTypes';
import { indexShift } from './overviewWorkModel';

/** «Между сессиями» (клиент с приложением): индекс «было → стало» с даты прошлой заметки и три последние записи.
 *  Нет ни того, ни другого — блока нет. */
export function OverviewBetween({ detail, sinceDay }: { detail: ClientDetail; sinceDay: string | null }) {
  const shift = indexShift(detail.clientHistory, sinceDay);
  const rows = diaryPreview(detail.clientDiary, 3);
  if (!shift && rows.length === 0) return null;
  return (
    <OverviewSheet
      kind="between" title="Между сессиями"
      sub={shift && `Индекс${sinceDay ? ' с прошлой сессии' : ''}: ${fmtIndex(shift.from)} → ${fmtIndex(shift.to)}`}
      aside={rows.length > 0 && <button type="button" className="ds-link ov2-act" onClick={() => detail.setClientTab('client_notes')}>Все записи →</button>}
    >
      {rows.length > 0 && <OverviewEntryRows entries={rows} />}
    </OverviewSheet>
  );
}
