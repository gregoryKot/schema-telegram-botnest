import type { CSSProperties } from 'react';
import '../../styles/therapist-tabs.css';
import '../../styles/therapist-sessions-tasks.css';
import '../../styles/therapist-tasks-blank.css';
import { ENTITY_LOOK, PAPER_HUE } from '../../../../shared/src/theme/entityLook';
import { todayStr } from '../../utils/format'; import { DateField } from '../DateField';
import type { ClientDetail } from './clientSheetTypes';
import { LimitedTextarea } from '../../../../shared/src/components/LimitedTextarea';
import { SESSION_NOTE_MAX } from '../../../../shared/src/limits/textLimits';
import { BlankSection } from './blank/BlankSection';
import { SessionArchive } from './SessionArchive';
import { SessionWorkBlock } from './SessionWorkBlock'; import { SessionPlanBlock } from './SessionPlanBlock';
import { hasCustomMode, useCustomModeNames } from './useCustomModeNames';

interface Props {
  detail: ClientDetail;
  /** Вкладку открыли строкой журнала «На сессиях»: id записи, которую показать (один раз). */
  takeFocus?: () => number | null;
  onAssign?: () => void; // общий лист выдачи, как у «+ Задание» шапки
}

// «Бланк»: цветной лист — только у новой заметки, прошлые сессии — строки (дата, первая фраза, номер), раскрываются по тапу.
export function ClientSessionsTab({ detail, takeFocus, onAssign }: Props) {
  const { newNoteDate, setNewNoteDate, newNoteText, setNewNoteText, addNote, noteSaving, noteError, notesPage, removeNote } = detail;
  const canSave = (!!newNoteText.trim() || detail.newNoteWork.length > 0 || detail.newNotePlanIds.length > 0) && !noteSaving; // с пунктами «Что делали» или плана текст не обязателен
  // Свои режимы нужны выбору в открытом пункте и подписям записей, где они отмечены.
  const customModes = useCustomModeNames(detail.newNoteWork.length > 0 || notesPage.notes.some(n => hasCustomMode(n.work)));
  const save = () => { if (canSave) void addNote(); }; // addNote ловит сбой сам: noteError над списком
  const meta = <span className="tb-note-meta">Сессия {notesPage.total + 1} · <DateField label="Дата заметки" value={newNoteDate || todayStr()} onChange={setNewNoteDate} /></span>;
  return (
    <div className="ds-page tk-tab">
      <div className="tcp-blank tcp-blank--one tsd-split">
        <div className="tcp-blank-col">
        <BlankSection sign={ENTITY_LOOK.note.sign} title="Новая заметка" meta={meta}>
        <div className="pp-paper tcp-sheet-text tsd-note" style={{ '--h': PAPER_HUE.straw } as CSSProperties}>
        <LimitedTextarea aria-label="Заметка о сессии"
          max={SESSION_NOTE_MAX}
          className="ds-textarea tsd-area"
          value={newNoteText}
          onChange={e => setNewNoteText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); } }}
          rows={2}
          placeholder="Наблюдения, гипотезы, динамика, план следующей встречи…"
        />
        <div className="ds-label tsd-work-label">Над чем работали</div>
        {detail.selectedClient && <SessionPlanBlock clientId={detail.selectedClient.urlCode} selected={detail.newNotePlanIds} onChange={detail.setNewNotePlanIds} reloadKey={notesPage.notes[0]?.id} />}
        <SessionWorkBlock detail={detail} customModes={customModes} />
        <div className="tsd-note-foot">
          <span className="tb-hint kbd-hint">⌘ + Enter — сохранить</span>
          <div className="tb-actions">
            {onAssign && <button type="button" onClick={onAssign} className="ds-btn ds-btn--lg ds-btn--secondary">Выдать задание</button>}
            {newNoteText.trim() && (
              <button onClick={() => setNewNoteText('')} className="ds-btn ds-btn--sm ds-btn--secondary">Отмена</button>
            )}
            <button onClick={save} disabled={!canSave} aria-busy={noteSaving || undefined} className="ds-btn ds-btn--lg tsd-save">
              {noteSaving ? 'Сохраняю…' : 'Сохранить итог сессии'}
            </button>
          </div>
        </div>
        {noteError && <div className="tb-error">{noteError}</div>}
      </div>
        </BlankSection>
        <SessionArchive page={notesPage} removeNote={removeNote} takeFocus={takeFocus} customModes={customModes} clientId={detail.selectedClient?.urlCode} onOpenPlan={() => detail.setClientTab('plan')} />
        </div>
      </div>
    </div>
  );
}
