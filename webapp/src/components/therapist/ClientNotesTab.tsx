import { useState } from 'react';
import '../../styles/therapist-tabs.css';
import { buildNoteItems, countByFilter, filterNotes, FILTERS, type DiaryEntry, type ModeNoteData, type NoteFilter, type SchemaNoteData } from './notesModel';
import { NoteCard } from './NoteCard';
import { TabTitle } from './TabTitle';
import { PaperEmpty } from '../art/PaperEmpty';
import { ClientEmptyPaper } from './ClientEmptyPaper';
import { LineTabs } from '../LineTabs';

interface Props { clientSchemaNotesData: SchemaNoteData[]; clientModeNotesData: ModeNoteData[]; clientDiary: DiaryEntry[] }

export function ClientNotesTab({ clientSchemaNotesData, clientModeNotesData, clientDiary }: Props) {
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
  const shown = filterNotes(all, filter);
  return (
    <div className="ds-page">
      <div className="ds-head-row tb-notes-head">
        <TabTitle title="Записи клиента" className="tb-tab-title--desk" />
        <LineTabs look="quiet" className="lt-quiet--mark" label="Тип записей" value={filter} onPick={setFilter} tabs={FILTERS.map(f => (
          { id: f.id, label: <>{f.label}{'\u00a0'}<span className="ds-count lt-count tb-notes-count">{counts[f.id]}</span></> }
        ))} />
      </div>
      {shown.length === 0 ? <PaperEmpty>В этой категории записей нет</PaperEmpty> : (
        <div className="tb-notes">
          {shown.map(item => <NoteCard key={item.key} item={item} expanded={openKey === item.key}
            onToggle={() => setOpenKey(openKey === item.key ? null : item.key)} />)}
        </div>
      )}
    </div>
  );
}
