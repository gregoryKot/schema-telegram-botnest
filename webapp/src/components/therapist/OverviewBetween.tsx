import type { ClientDetail } from './clientSheetTypes';
import { BlankRow, BlankRows } from './blank/BlankRow';
import { BlankSection } from './blank/BlankSection';
import { noteLook } from './noteLook';
import { buildNoteItems } from './notesModel';
import { fmtDate } from '../../utils/format';
import { SignArt } from '../art/SignArt';

/** «Между сессиями» (клиент с приложением): три последние записи клиента строками; тап ведёт во вкладку «Записи клиента».
 *  Записей нет — блока нет. */
export function OverviewBetween({ detail }: { detail: Pick<ClientDetail, 'clientDiary' | 'setClientTab'> }) {
  const items = buildNoteItems(detail.clientDiary, [], []).slice(0, 3);
  if (items.length === 0) return null;
  const open = () => detail.setClientTab('client_notes');
  return (
    <BlankSection sign="sheets" title="Между сессиями" meta={items.length}>
      <BlankRows>
        {items.map((i) => (
          <BlankRow key={i.key} onClick={open} title={i.title} sub={i.excerpt || undefined} right={i.typeLabel}
            lead={<>{i.date && <span className="tcp-row-date">{fmtDate(i.date)}</span>}<SignArt sign={noteLook(i.kind).sign} size="nav" /></>} />
        ))}
      </BlankRows>
      <button type="button" className="ds-link tcp-more tcp-blank-more" onClick={open}>Все записи</button>
    </BlankSection>
  );
}
