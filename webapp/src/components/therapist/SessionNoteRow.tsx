import { useState, type Ref } from 'react';
import type { TherapistNote } from '../../api';
import { fmtDate } from '../../utils/format';
import { Disclosure } from '../../../../shared/src/components/Disclosure';
import { MMIcon } from '../modeMapIcons';
import { SessionNoteExtras } from './SessionNoteExtras';
import { notePreview } from './sessionArchiveModel';
import type { NamedMode } from './useCustomModeNames';

const CLASSES = { root: 'tb-sn', btn: 'ds-list-row ds-list-row--hover tb-sn-head', label: 'tb-sn-date', chev: 'ds-fold-chev tb-sn-chev', body: 'tb-sn-body' };

interface Props {
  note: TherapistNote;
  /** «Сессия N»; пока номер неизвестен — строки с ним нет. */
  number?: number;
  /** Запись, к которой пришли из журнала «На сессиях»: подсвечена и раскрыта. */
  focus?: boolean;
  /** Раскрыта с начала (свежая запись архива). */
  open?: boolean;
  rowRef?: Ref<HTMLDivElement>; onToggle?: (shown: boolean) => void;
  onDelete?: () => void;
  customModes?: NamedMode[]; planTitles?: ReadonlyMap<number, string>;
  /** Переход во вкладку «План работы» по строке «Из плана»; `itemId` — первый показанный пункт. */
  onOpenPlan?: (itemId?: number) => void;
}

/** Строка архива заметок — свёртка: дата, первая фраза и номер сессии; раскрытая — полный текст на месте фразы, под ним «Что делали», «Из плана» и удаление. */
export function SessionNoteRow({ note, number, focus, open, rowRef, onToggle, onDelete, customModes, planTitles, onOpenPlan }: Props) {
  const [shown, setShown] = useState(!!(open || focus));
  return (
    <div ref={rowRef}>
      <Disclosure
        classes={CLASSES} className={focus ? 'tsd-fold--focus' : undefined} open={shown} onToggle={() => { setShown(!shown); onToggle?.(!shown); }}
        title={fmtDate(note.date)}
        sub={<>
          <span className={shown ? 'tb-sn-prev tsd-text' : 'tb-sn-prev'}>{shown ? note.text : notePreview(note.text ?? '')}</span>
          {number !== undefined && <span className="tb-sn-num">Сессия {number}</span>}
        </>}
      >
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
