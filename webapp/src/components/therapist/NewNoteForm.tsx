import type { CSSProperties } from 'react';
import { PAPER_HUE } from '../../../../shared/src/theme/entityLook';
import { LimitedTextarea } from '../../../../shared/src/components/LimitedTextarea';
import { SESSION_NOTE_MAX } from '../../../../shared/src/limits/textLimits';
import type { UserId } from '../../api';
import { reportSessionPlan } from './sessionPlanLoad';
import { useTr } from '../../utils/addressForm';
import type { ClientDetail } from './clientSheetTypes';
import { SessionPlanBlock } from './SessionPlanBlock';
import { SessionWorkBlock } from './SessionWorkBlock';
import { useSessionPlan } from './useSessionPlan';
import { topUpSession } from './topUpSession';
import type { NamedMode } from './useCustomModeNames';

/** «Новая заметка»: текст, отметки дел сессии и «что делали»; `onAssign` — общий лист выдачи. */
export function NewNoteForm({ detail, customModes, onAssign }: { detail: ClientDetail; customModes?: NamedMode[]; onAssign?: () => void }) {
  const tr = useTr();
  const { newNoteText, setNewNoteText, noteSaving, noteError, notesPage, selectedClient: client } = detail;
  const plan = useSessionPlan(client, detail.notes, detail.newNoteDonePlanIds, detail.setNewNoteDonePlanIds, `${notesPage.total}:${notesPage.notes[0]?.id}`);
  const marksPending = plan.loading && detail.newNoteDonePlanIds.length > 0; // список ещё не пришёл — отметки потерялись бы
  const canSave = (!!newNoteText.trim() || detail.newNoteWork.length > 0 || plan.doneIds.length > 0) && !noteSaving && !marksPending;
  // Добор идёт после записи и не держит кнопку; сбой на сохранённую заметку не влияет.
  const topUp = async (clientId: UserId) => {
    await topUpSession(clientId, tr).catch((error: unknown) => reportSessionPlan('session sheet top up failed', error));
    await plan.reload();
  };
  const save = () => {
    if (!canSave) return;
    const ids = plan.doneIds;
    void detail.addNote(ids, client && ids.length > 0 ? () => void topUp(client.urlCode) : undefined); // сбой addNote покажет noteError
  };
  return (
    <div className="tsd-note" style={{ '--h': PAPER_HUE.straw } as CSSProperties}>
      <LimitedTextarea aria-label="Заметка о сессии"
        max={SESSION_NOTE_MAX}
        className="tsd-field"
        value={newNoteText}
        onChange={e => setNewNoteText(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); } }}
        rows={2}
        placeholder="Наблюдения, гипотезы, динамика, план следующей встречи…"
      />
      <SessionPlanBlock plan={plan}>
        <SessionWorkBlock detail={detail} customModes={customModes} />
      </SessionPlanBlock>
      <div className="tsd-note-foot">
        {onAssign && <button type="button" onClick={onAssign} className="tsd-link">Выдать задание</button>}
        <button type="button" onClick={save} disabled={!canSave} aria-busy={noteSaving || undefined} className="ds-btn tsd-save">
          {noteSaving ? 'Сохраняю…' : 'Сохранить'}
        </button>
      </div>
      {noteError && <div className="tb-error">{noteError}</div>}
    </div>
  );
}
