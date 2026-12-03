import { useState } from 'react';
import type { TherapistNote } from '../../../../shared/src/apiTypes';
import { workTitle } from '../../../../shared/src/therapy/sessionWork/names';
import { normalizeSessionWork } from '../../../../shared/src/therapy/sessionWork/normalize';
import { fmtDate, todayStr } from '../../utils/format';
import { isLongNote, latestNote, pastLabel } from './overviewWorkModel';

/** «Прошлая сессия · 3 окт · 2 месяца назад»: заметка целиком (длинная — восемь строк и «Показать целиком»), под ней
 *  «Делали: …» из пунктов «Что делали». Заметок нет — блока нет. */
export function OverviewLastSession({ notes }: { notes: readonly TherapistNote[] }) {
  const [open, setOpen] = useState(false);
  const note = latestNote(notes);
  if (!note) return null;
  const ago = pastLabel(note.date, todayStr());
  const did = normalizeSessionWork(note.work).map(workTitle).filter(Boolean);
  const clamped = !open && isLongNote(note.text);
  return (
    <section className="tk-sec">
      <h2 className="ds-label tk-sec-label">Прошлая сессия · {fmtDate(note.date)}{ago && ` · ${ago}`}</h2>
      {note.text && <p className={`ov2-note${clamped ? ' is-clamped' : ''}`}>{note.text}</p>}
      {clamped && <button type="button" className="ds-link ov2-act" onClick={() => setOpen(true)}>Показать целиком</button>}
      {did.length > 0 && <p className="ds-sub ov2-did">Делали: {did.join(' · ')}</p>}
    </section>
  );
}
