import type { CSSProperties } from 'react';
import type { TherapistNote } from '../../../../shared/src/apiTypes';
import { workTitle } from '../../../../shared/src/therapy/sessionWork/names';
import { normalizeSessionWork } from '../../../../shared/src/therapy/sessionWork/normalize';
import { PAPER_HUE } from '../../../../shared/src/theme/entityLook';
import { fmtDate, todayStr } from '../../utils/format';
import { BlankSection } from './blank/BlankSection';
import { OverviewClampText } from './OverviewClampText';
import { latestNote, pastLabel } from './overviewWorkModel';

const NOTE_LINES = 8;

/** «Прошлая сессия» — мягкий лист с текстом последней заметки и «Делали: …». Дата и давность — в подписи заголовка.
 *  Заметок нет — раздела нет. */
export function OverviewLastSession({ notes }: { notes: readonly TherapistNote[] }) {
  const note = latestNote(notes);
  if (!note) return null;
  const did = normalizeSessionWork(note.work).map(workTitle).filter(Boolean);
  const meta = [fmtDate(note.date), pastLabel(note.date, todayStr())].filter(Boolean).join(' · ');
  return (
    <BlankSection sign="talk" title="Прошлая сессия" meta={meta}>
      <div className="pp-paper tcp-sheet-text" style={{ '--h': PAPER_HUE.sky } as CSSProperties}>
        {note.text && <OverviewClampText key={note.id} text={note.text} lines={NOTE_LINES} />}
        {did.length > 0 && <p className="tcp-sheet-foot ov-did">Делали: {did.join(' · ')}</p>}
      </div>
    </BlankSection>
  );
}
