import { useState } from 'react';
import '../../styles/therapist-notes.css';
import '../../styles/therapist-blank.css'; // tk-tab, tcp-blank--lead
import { buildNoteItems, countByFilter, filterNotes, splitByMeeting, FILTERS, type DiaryEntry, type ModeNoteData, type NoteFilter, type NoteItem, type SchemaNoteData } from './notesModel';
import { NoteCard } from './NoteCard';
import { BlankSection } from './blank/BlankSection';
import { BlankRows } from './blank/BlankRow';
import { PaperEmpty } from '../art/PaperEmpty';
import { ClientNotesEmpty } from './ClientNotesEmpty';
import type { AssignPreset } from './assignTemplates';
import { LineTabs } from '../LineTabs';
import { fmtDate } from '../../utils/format';

interface Props {
  clientSchemaNotesData: SchemaNoteData[]; clientModeNotesData: ModeNoteData[]; clientDiary: DiaryEntry[];
  /** День прошлой встречи (последняя запись сессии, YYYY-MM-DD); нет — все записи тихим списком. */
  meetingDay?: string | null;
  onAssign: (preset: AssignPreset) => void;
}

// «Записи клиента» в языке «бланка»: фильтр подвкладками; записи после прошлой встречи и раньше — строками двух разделов,
// карточки схем и режимов — раздел справа (на телефоне — под записями).
export function ClientNotesTab({ clientSchemaNotesData, clientModeNotesData, clientDiary, meetingDay = null, onAssign }: Props) {
  const [filter, setFilter] = useState<NoteFilter>('all');
  const [openKey, setOpenKey] = useState<string | null>(null);
  const all = buildNoteItems(clientDiary, clientSchemaNotesData, clientModeNotesData);

  if (all.length === 0) return <ClientNotesEmpty onAssign={onAssign} />;
  const counts = countByFilter(all);
  const { after, earlier, cards } = splitByMeeting(filterNotes(all, filter), meetingDay);
  const list = (items: NoteItem[]) => <BlankRows>{items.map(item => <NoteCard key={item.key} item={item} expanded={openKey === item.key}
    onToggle={() => setOpenKey(openKey === item.key ? null : item.key)} />)}</BlankRows>;
  const empty = after.length + earlier.length + cards.length === 0;
  return (
    <div className="ds-page tk-tab tk-col">
      <LineTabs look="scroll" className="tk-subtabs" label="Тип записей" value={filter} onPick={setFilter}
        tabs={FILTERS.map(f => ({ id: f.id, label: f.label, count: counts[f.id] }))} />
      {empty ? <PaperEmpty>В этой категории записей нет</PaperEmpty> : (
        <div className="tcp-blank tcp-blank--lead">
          {(after.length > 0 || earlier.length > 0) && (
            <div className="tcp-blank-col">
              {after.length > 0 && meetingDay && (
                <BlankSection title={`После встречи ${fmtDate(meetingDay)}`} meta={after.length}>{list(after)}</BlankSection>
              )}
              {earlier.length > 0 && (
                <BlankSection title={after.length > 0 ? 'Раньше' : 'Записи'} meta={earlier.length}>{list(earlier)}</BlankSection>
              )}
            </div>
          )}
          {cards.length > 0 && <BlankSection title="Карточки" meta={cards.length}>{list(cards)}</BlankSection>}
        </div>
      )}
    </div>
  );
}

/** Ряд отбора при сбое загрузки: на месте, «—» держит место чисел. */
export const NotesFilterStub = () => <LineTabs look="scroll" className="tk-subtabs" label="Тип записей" value="all" onPick={() => {}} disabled tabs={FILTERS.map(f => ({ ...f, count: '—' as const }))} />;
