import type { CSSProperties } from 'react';
import '../../styles/therapist-tabs.css';
import '../../styles/therapist-sessions-tasks.css';
import { ENTITY_LOOK } from '../../../../shared/src/theme/entityLook';
import { fmtDate, todayStr } from '../../utils/format'; import { DateField } from '../DateField';
import type { ClientDetail } from './clientSheetTypes';
import { LimitedTextarea } from '../../../../shared/src/components/LimitedTextarea';
import { SESSION_NOTE_MAX } from '../../../../shared/src/limits/textLimits';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import { Sign } from './SignArt';
import { SessionArchive } from './SessionArchive';
import { SessionWorkBlock } from './SessionWorkBlock'; import { SessionPlanBlock } from './SessionPlanBlock';
import { hasCustomMode, useCustomModeNames } from './useCustomModeNames';
import { sessionsStatus } from './sessionArchiveModel';

interface Props {
  detail: ClientDetail;
  /** Вкладку открыли строкой журнала «На сессиях»: id записи, которую показать (один раз). */
  takeFocus?: () => number | null;
}

// Стиль D: тихая строка статуса, цветной лист — только у новой заметки, архив — свёрнутые строки.
export function ClientSessionsTab({ detail, takeFocus }: Props) {
  const { newNoteDate, setNewNoteDate, newNoteText, setNewNoteText, addNote, noteSaving, noteError, notesPage, removeNote } = detail;
  const canSave = (!!newNoteText.trim() || detail.newNoteWork.length > 0 || detail.newNotePlanIds.length > 0) && !noteSaving; // с пунктами «Что делали» или плана текст не обязателен
  // Свои режимы нужны выбору в открытом пункте и подписям записей, где они отмечены.
  const customModes = useCustomModeNames(detail.newNoteWork.length > 0 || notesPage.notes.some(n => hasCustomMode(n.work)));
  const save = () => { if (canSave) void addNote(); }; // addNote ловит сбой сам: noteError над списком
  const status = sessionsStatus(notesPage);
  return (
    <div className="ds-page tb-page--narrow">
      {status && (
        <div className="tsd-status">
          <span>{status.total} {pluralRu(status.total, 'сессия', 'сессии', 'сессий')}</span>
          <i aria-hidden="true" />
          <span>последняя {fmtDate(status.lastDate)}</span>
        </div>
      )}
      <section className="tsd-sheet tsd-note" aria-label="Новая заметка" style={{ '--h': ENTITY_LOOK.note.hue } as CSSProperties}>
        <div className="tsd-note-head">
          <div>
            <div className="tsd-eyebrow">
              <span>Сессия {notesPage.total + 1} ·</span>
              <DateField label="Дата заметки" value={newNoteDate || todayStr()} onChange={setNewNoteDate} />
            </div>
            <h2 className="tsd-title">Новая заметка</h2>
          </div>
          <Sign kind="pebbles" />
        </div>
        <LimitedTextarea
          max={SESSION_NOTE_MAX}
          className="ds-textarea tsd-area"
          value={newNoteText}
          onChange={e => setNewNoteText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); } }}
          rows={4}
          placeholder="Наблюдения, гипотезы, динамика, план следующей встречи…"
        />
        <div className="ds-label tsd-work-label">Над чем работали</div>
        {detail.selectedClient && <SessionPlanBlock clientId={detail.selectedClient.telegramId} selected={detail.newNotePlanIds} onChange={detail.setNewNotePlanIds} reloadKey={notesPage.notes[0]?.id} />}
        <SessionWorkBlock detail={detail} customModes={customModes} />
        <div className="tsd-note-foot">
          <span className="tb-hint kbd-hint">⌘ + Enter — сохранить</span>
          <div className="tb-actions">
            {newNoteText.trim() && (
              <button onClick={() => setNewNoteText('')} className="ds-btn ds-btn--sm ds-btn--secondary">Отмена</button>
            )}
            <button onClick={save} disabled={!canSave} aria-busy={noteSaving || undefined} className="ds-btn ds-btn--lg tsd-save">
              {noteSaving ? 'Сохраняю…' : 'Сохранить итог сессии'}
            </button>
          </div>
        </div>
        {noteError && <div className="tb-error">{noteError}</div>}
      </section>
      <SessionArchive page={notesPage} removeNote={removeNote} takeFocus={takeFocus} customModes={customModes} clientId={detail.selectedClient?.telegramId} onOpenPlan={() => detail.setClientTab('plan')} />
    </div>
  );
}
