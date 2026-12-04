import { useState } from 'react';
import '../../styles/therapist-notes.css';
import { buildNoteItems, countByFilter, filterNotes, splitByMeeting, FILTERS, type DiaryEntry, type ModeNoteData, type NoteFilter, type NoteItem, type SchemaNoteData } from './notesModel';
import { NoteCard } from './NoteCard';
import { TabFold } from './TabFold';
import { PaperEmpty } from '../art/PaperEmpty';
import { ClientEmptyPaper } from './ClientEmptyPaper';
import { LineTabs } from '../LineTabs';
import { hueStyle } from '../../lib/tone';
import { ENTITY_LOOK } from '../../../../shared/src/theme/entityLook';
import { fmtDate } from '../../utils/format';

interface Props {
  clientSchemaNotesData: SchemaNoteData[]; clientModeNotesData: ModeNoteData[]; clientDiary: DiaryEntry[];
  /** День прошлой встречи (последняя запись сессии, YYYY-MM-DD); нет — все записи тихим списком. */
  meetingDay?: string | null;
}

// «Записи клиента» (стиль D): фильтр подвкладками; записи после прошлой встречи — на цветном листе, раньше — тихим
// списком; карточки схем и режимов — свёрткой справа (на телефоне — под записями).
export function ClientNotesTab({ clientSchemaNotesData, clientModeNotesData, clientDiary, meetingDay = null }: Props) {
  const [filter, setFilter] = useState<NoteFilter>('all');
  const [openKey, setOpenKey] = useState<string | null>(null);
  const all = buildNoteItems(clientDiary, clientSchemaNotesData, clientModeNotesData);

  if (all.length === 0) {
    return (
      <div className="ds-page">
        <ClientEmptyPaper kind="diary" title="Клиент ещё не заполнял дневник" text="Клиент ведёт дневники у себя. Записи, которыми он поделился, появятся здесь" />
      </div>
    );
  }
  const counts = countByFilter(all);
  const { after, earlier, cards } = splitByMeeting(filterNotes(all, filter), meetingDay);
  const list = (items: NoteItem[]) => items.map(item => <NoteCard key={item.key} item={item} expanded={openKey === item.key}
    onToggle={() => setOpenKey(openKey === item.key ? null : item.key)} />);
  const empty = after.length + earlier.length + cards.length === 0;
  return (
    <div className="ds-page">
      <LineTabs look="scroll" label="Тип записей" value={filter} onPick={setFilter}
        tabs={FILTERS.map(f => ({ id: f.id, label: f.label, count: counts[f.id] }))} />
      {empty ? <PaperEmpty>В этой категории записей нет</PaperEmpty> : (
        <div className="tn-cols">
          <div className="tn-main">
            {after.length > 0 && meetingDay && (<>
              <div className="ds-label tn-eyebrow">После встречи {fmtDate(meetingDay)} · {after.length}</div>
              <section className="tn-sheet" style={hueStyle(ENTITY_LOOK.journey.hue)}>{list(after)}</section>
            </>)}
            {earlier.length > 0 && (<>
              {after.length > 0 && <div className="ds-label tn-eyebrow">Раньше</div>}
              <div className="tn-quiet">{list(earlier)}</div>
            </>)}
          </div>
          {cards.length > 0 && (
            <aside className="tn-side">
              <TabFold title="Карточки" count={cards.length} defaultOpen>{list(cards)}</TabFold>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
