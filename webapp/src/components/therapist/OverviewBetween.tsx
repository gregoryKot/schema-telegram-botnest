import type { ClientDetail } from './clientSheetTypes';
import { BlankRow, BlankRows } from './blank/BlankRow';
import { BlankSection } from './blank/BlankSection';
import { noteLook } from './noteLook';
import { buildNoteItems, splitByMeeting } from './notesModel';
import { OverviewQuietLine } from './OverviewQuietLine';
import { indexShiftText } from './overviewRecallModel';
import { indexShift } from './overviewWorkModel';
import { fmtDate } from '../../utils/format';
import { SignArt } from '../art/SignArt';

const ROWS = 3;

/** «Между сессиями» (клиент с приложением): как сдвинулся индекс дня и три последние записи с прошлой сессии (`lastDay`;
 *  сессий ещё не было — из всех). Новых записей нет — так и сказано; клиент ничего не записывал — блока нет. */
export function OverviewBetween({ detail, lastDay }: { detail: Pick<ClientDetail, 'clientDiary' | 'clientHistory' | 'setClientTab'>; lastDay: string | null }) {
  const items = buildNoteItems(detail.clientDiary, [], []);
  const fresh = lastDay ? splitByMeeting(items, lastDay).after : items;
  const shift = indexShift(detail.clientHistory, lastDay);
  const open = () => detail.setClientTab('client_notes');
  const quiet = fresh.length === 0 && items.length > 0 && <OverviewQuietLine text="С прошлой сессии записей нет" action="Все записи" onAction={open} />;
  if (!shift && fresh.length === 0) return quiet || null;
  const index = shift && indexShiftText(shift);
  return (
    <BlankSection sign="sheets" title="Между сессиями" meta={fresh.length || undefined}>
      <BlankRows>
        {index && <BlankRow title={index.title} sub={index.sub} />}
        {fresh.slice(0, ROWS).map((i) => (
          <BlankRow key={i.key} onClick={open} title={i.title} sub={i.excerpt || undefined} right={i.typeLabel}
            lead={<>{i.date && <span className="tcp-row-date">{fmtDate(i.date)}</span>}<SignArt sign={noteLook(i.kind).sign} size="nav" /></>} />
        ))}
      </BlankRows>
      {quiet || (fresh.length > 0 && <button type="button" className="ds-link tcp-more tcp-blank-more" onClick={open}>Все записи</button>)}
    </BlankSection>
  );
}
