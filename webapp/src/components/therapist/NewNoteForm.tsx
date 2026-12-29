import { useEffect, useState, type CSSProperties } from 'react';
import { PAPER_HUE } from '../../../../shared/src/theme/entityLook';
import { LimitedTextarea } from '../../../../shared/src/components/LimitedTextarea';
import { SESSION_NOTE_MAX } from '../../../../shared/src/limits/textLimits';
import { api, type UserId } from '../../api';
import { trackPlanItemStatus } from '../../../../shared/src/share/planAnalytics';
import { cardSessionPlan, reportSessionPlan } from './sessionPlanLoad';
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
  const plan = useSessionPlan(client, detail.notes, detail.newNoteDonePlanIds, detail.setNewNoteDonePlanIds, `${notesPage.total}:${notesPage.notes[0]?.id}`, cardSessionPlan(detail.clientPlan));
  const { keepPlanItems } = detail;
  useEffect(() => { if (plan.data && !plan.data.failed) keepPlanItems(plan.data.items, plan.data.path); }, [plan.data, keepPlanItems]); // следующий вход — сразу со свежими делами
  const marksPending = plan.loading && detail.newNoteDonePlanIds.length > 0; // список ещё не пришёл — отметки потерялись бы
  const canSave = (!!newNoteText.trim() || detail.newNoteWork.length > 0 || plan.hasMarks) && !noteSaving && !marksPending;
  const [savedFor, setSavedFor] = useState<string | null>(null); // чья запись только что ушла; новый ввод гасит строку
  // Добор идёт после записи и не держит кнопку; сбой на сохранённую заметку не влияет.
  const topUp = async (clientId: UserId) => {
    await topUpSession(clientId, tr).catch((error: unknown) => reportSessionPlan('session sheet top up failed', error));
    await plan.reload();
  };
  const save = () => {
    if (!canSave) return;
    const { doneIds: ids, fresh } = plan;
    setSavedFor(null);
    void detail.addNote(ids, client ? () => {
      setSavedFor(client.urlCode);
      fresh.forEach((i) => trackPlanItemStatus(api, 'done', i.phaseId !== null));
      if (ids.length > 0) void topUp(client.urlCode);
    } : undefined); // сбой addNote покажет noteError
  };
  return (
    <div className="tsd-note" style={{ '--h': PAPER_HUE.straw } as CSSProperties}>
      <LimitedTextarea aria-label="Заметка о сессии"
        max={SESSION_NOTE_MAX}
        className="tsd-field"
        value={newNoteText}
        onChange={e => { setSavedFor(null); setNewNoteText(e.target.value); }}
        onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); } }}
        rows={2}
        placeholder="Наблюдения, гипотезы, динамика, план следующей встречи…"
      />
      <SessionPlanBlock plan={plan} expanded={detail.newNoteWork.length > 0}>
        <SessionWorkBlock detail={detail} customModes={customModes} />
      </SessionPlanBlock>
      <p className="tsd-saved" role="status">{savedFor !== null && savedFor === client?.urlCode && !canSave && !noteSaving ? '✓ Заметка сохранена' : ''}</p>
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
