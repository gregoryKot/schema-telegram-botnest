import '../../styles/therapist-tabs.css';
import '../../styles/therapist-sessions-tasks.css';
import '../../styles/therapist-tasks-blank.css';
import { todayStr } from '../../utils/format'; import { DateField } from '../DateField';
import type { ClientDetail } from './clientSheetTypes';
import { BlankSection } from './blank/BlankSection';
import { SessionArchive } from './SessionArchive';
import { NewNoteForm } from './NewNoteForm';
import { hasCustomMode, useCustomModeNames } from './useCustomModeNames';

interface Props {
  detail: ClientDetail;
  /** Вкладку открыли строкой журнала «На сессиях»: id записи, которую показать (один раз). */
  takeFocus?: () => number | null;
  onAssign?: () => void; // общий лист выдачи, как у «+ Задание» шапки
}

// Новая заметка и под ней прошлые сессии строками (дата, первая фраза, номер), раскрываются по тапу.
export function ClientSessionsTab({ detail, takeFocus, onAssign }: Props) {
  const { newNoteDate, setNewNoteDate, notesPage, removeNote } = detail;
  // Свои режимы нужны выбору в открытом пункте и подписям записей, где они отмечены.
  const customModes = useCustomModeNames(detail.newNoteWork.length > 0 || notesPage.notes.some(n => hasCustomMode(n.work)));
  const meta = <span className="tb-note-meta">Сессия {notesPage.total + 1} · <DateField label="Дата заметки" value={newNoteDate || todayStr()} onChange={setNewNoteDate} /></span>;
  return (
    <div className="ds-page tk-tab tk-col">
      <div className="tcp-blank tcp-blank--one tsd-split">
        <div className="tcp-blank-col">
          <BlankSection title="Новая заметка" meta={meta}>
            <NewNoteForm key={detail.selectedClient?.urlCode} detail={detail} customModes={customModes} onAssign={onAssign} />
          </BlankSection>
          <SessionArchive page={notesPage} removeNote={removeNote} takeFocus={takeFocus} customModes={customModes} clientId={detail.selectedClient?.urlCode} onOpenPlan={() => detail.setClientTab('plan')} />
        </div>
      </div>
    </div>
  );
}
