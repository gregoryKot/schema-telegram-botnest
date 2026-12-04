import { useState, type CSSProperties } from 'react';
import type { TherapistNote } from '../../../../shared/src/apiTypes';
import { workTitle } from '../../../../shared/src/therapy/sessionWork/names';
import { normalizeSessionWork } from '../../../../shared/src/therapy/sessionWork/normalize';
import { ENTITY_LOOK } from '../../../../shared/src/theme/entityLook';
import { fmtDate, todayStr } from '../../utils/format';
import { isLongNote, latestNote, pastLabel } from './overviewWorkModel';
import { Sign } from './SignArt';

/** «Прошлая сессия» — единственный цветной лист «Обзора»: заметка (длинная — восемь строк и «Показать целиком») и «Делали: …». Заметок нет — листа нет. */
export function OverviewLastSession({ notes }: { notes: readonly TherapistNote[] }) {
  const [open, setOpen] = useState(false);
  const note = latestNote(notes);
  if (!note) return null;
  const did = normalizeSessionWork(note.work).map(workTitle).filter(Boolean);
  const clamped = !open && isLongNote(note.text);
  return (
    <section className="tsd-sheet tsd-note" aria-label="Прошлая сессия" style={{ '--h': ENTITY_LOOK.note.hue } as CSSProperties}>
      <div className="tsd-note-head"><div><div className="tsd-eyebrow">{[fmtDate(note.date), pastLabel(note.date, todayStr())].filter(Boolean).join(' · ')}</div><h2 className="tsd-title">Прошлая сессия</h2></div><Sign kind="pebbles" /></div>
      {note.text && <p className={`tsd-text ov-note${clamped ? ' is-clamped' : ''}`}>{note.text}</p>}
      {clamped && <button type="button" className="ds-link tcp-more" onClick={() => setOpen(true)}>Показать целиком</button>}
      {did.length > 0 && <p className="tsd-note-foot ov-did">Делали: {did.join(' · ')}</p>}
    </section>
  );
}
