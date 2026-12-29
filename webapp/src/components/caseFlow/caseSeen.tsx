// Кто увидит разбор: запись уходит в дневник режимов, а его видит подключённый терапевт.
// Грузится при открытии потока — строка готова раньше, чем дойдут до тапа, который сохраняет.
import { createContext, useContext, type ReactNode } from 'react';
import { api } from '../../api';
import { useTr } from '../../utils/addressForm';
import { useDiaryAccess } from '../../../../shared/src/diary/useDiaryAccess';
import { diaryPrivacyNote } from '../../../../shared/src/diary/diaryPrivacy';
import { glue } from '../../../../shared/src/utils/typo';

const CaseSeenContext = createContext<string | null>(null);

export function CaseSeenProvider({ children }: { children: ReactNode }) {
  const tr = useTr();
  const access = useDiaryAccess(api.getTherapyRelation, api.getSettings);
  const note = access === 'therapist-sees' ? diaryPrivacyNote(access, tr) : null;
  return <CaseSeenContext.Provider value={note}>{children}</CaseSeenContext.Provider>;
}

/** Строка перед сохранением; без терапевта (и пока связь не загрузилась) её нет. */
export function CaseSeenNote() {
  const note = useContext(CaseSeenContext);
  return note ? <p className="cq-res-note">{glue(note)}</p> : null;
}
