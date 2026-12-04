import { useState, type Ref } from 'react';
import type { TherapistNote } from '../../api';
import { fmtDate } from '../../utils/format';
import { Disclosure } from '../../../../shared/src/components/Disclosure';
import { MMIcon } from '../modeMapIcons';
import { SessionNoteExtras } from './SessionNoteExtras';
import { notePreview } from './sessionArchiveModel';
import type { NamedMode } from './useCustomModeNames';

const CLASSES = { root: 'tsd-fold', btn: 'ds-list-row ds-list-row--hover tsd-fold-head', label: 'tsd-date', chev: 'ds-fold-chev tsd-chev', body: 'tsd-fold-body' };

interface Props {
  note: TherapistNote;
  /** «Сессия N»; пока номер неизвестен — строки с ним нет. */
  number?: number;
  /** Запись, к которой пришли из журнала «На сессиях»: подсвечена и раскрыта. */
  focus?: boolean;
  /** Раскрыта с начала (свежая запись архива). */
  open?: boolean;
  rowRef?: Ref<HTMLDivElement>;
  onDelete?: () => void;
  customModes?: NamedMode[]; planTitles?: ReadonlyMap<number, string>;
  /** Переход во вкладку «План работы» по строке «Из плана». */
  onOpenPlan?: () => void;
}

/** Строка архива заметок — свёртка: дата, номер сессии и первая фраза; раскрытая — текст, «Что делали», «Из плана» и удаление. */
export function SessionNoteRow({ note, number, focus, open, rowRef, onDelete, customModes, planTitles, onOpenPlan }: Props) {
  const [shown, setShown] = useState(!!(open || focus));
  return (
    <div ref={rowRef}>
      <Disclosure
        classes={CLASSES} className={focus ? 'tsd-fold--focus' : undefined} open={shown} onToggle={() => setShown(!shown)}
        title={fmtDate(note.date)}
        sub={<>
          {number !== undefined && <span className="tsd-num">Сессия {number}</span>}
          {!shown && <span className="tsd-preview">{notePreview(note.text ?? '')}</span>}
        </>}
      >
        {note.text && <div className="tsd-text">{note.text}</div>}
        <SessionNoteExtras note={note} customModes={customModes} planTitles={planTitles} onOpenPlan={onOpenPlan} />
        {onDelete && (
          <div className="tsd-row-acts">
            <button type="button" onClick={onDelete} aria-label="Удалить заметку" className="ds-btn ds-btn--icon tb-del"><MMIcon name="trash" size={16} /></button>
          </div>
        )}
      </Disclosure>
    </div>
  );
}
