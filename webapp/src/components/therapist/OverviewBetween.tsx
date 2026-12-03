import { fmtIndex } from '../../../../shared/src/needs/dayIndex';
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
    <section className="tk-sec">
      <div className="ds-head-row tk-card-head">
        <h2 className="ds-label tk-sec-label">Между сессиями</h2>
        {rows.length > 0 && <button type="button" className="ds-link ov2-act" onClick={() => detail.setClientTab('client_notes')}>Все записи →</button>}
      </div>
      {shift && <p className="ds-sub ov2-shift">Индекс{sinceDay ? ' с прошлой сессии' : ''}: {fmtIndex(shift.from)} → {fmtIndex(shift.to)}</p>}
      <OverviewEntryRows entries={rows} />
    </section>
  );
}
