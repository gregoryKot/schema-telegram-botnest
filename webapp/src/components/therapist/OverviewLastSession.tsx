import { useState, type CSSProperties } from 'react';
import type { TherapistNote } from '../../../../shared/src/apiTypes';
import { workTitle } from '../../../../shared/src/therapy/sessionWork/names';
import { normalizeSessionWork } from '../../../../shared/src/therapy/sessionWork/normalize';
import { PAPER_HUE } from '../../../../shared/src/theme/entityLook';
import { fmtDate, todayStr } from '../../utils/format';
import { BlankSection } from './blank/BlankSection';
import { isLongNote, latestNote, pastLabel } from './overviewWorkModel';

/** «Прошлая сессия» — мягкий лист с текстом последней заметки (длинная — восемь строк и «Показать целиком») и «Делали: …».
 *  Дата и давность — в подписи заголовка. Заметок нет — раздела нет. */
export function OverviewLastSession({ notes }: { notes: readonly TherapistNote[] }) {
  const [open, setOpen] = useState(false);
  const note = latestNote(notes);
  if (!note) return null;
  const did = normalizeSessionWork(note.work).map(workTitle).filter(Boolean);
  const clamped = !open && isLongNote(note.text);
  const meta = [fmtDate(note.date), pastLabel(note.date, todayStr())].filter(Boolean).join(' · ');
  return (
    <BlankSection sign="talk" title="Прошлая сессия" meta={meta}>
      <div className="pp-paper tcp-sheet-text" style={{ '--h': PAPER_HUE.sky } as CSSProperties}>
        {note.text && <p className={`ov-note${clamped ? ' is-clamped' : ''}`}>{note.text}</p>}
        {clamped && <button type="button" className="ds-link tcp-more" onClick={() => setOpen(true)}>Показать целиком</button>}
        {did.length > 0 && <p className="tcp-sheet-foot ov-did">Делали: {did.join(' · ')}</p>}
      </div>
    </BlankSection>
  );
}
