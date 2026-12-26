import { useState } from 'react';
import { clearDraftAt } from '../utils/drafts';
import { restoreDraft, useDraftAutosave } from '../utils/useDraftAutosave';
import type { SessionWorkItem } from './sessionWork/types';

// Черновик «Новой заметки» живёт в localStorage под клиентом: переживает закрытие листа и перезагрузку;
// стирается после сохранения, выход из аккаунта чистит всё (clearLocalData).
export interface NoteDraft {
  text: string;
  date: string;
  work: SessionWorkItem[];
  donePlanIds: number[];
}

export const EMPTY_NOTE_DRAFT: NoteDraft = {
  text: '',
  date: '',
  work: [],
  donePlanIds: [],
};
const keyOf = (code: string | null) => `therapist_note_draft_${code ?? 'none'}`;

/** Сохранённый черновик клиента или пустой; поля битого черновика — пустые. */
export function restoreNoteDraft(id: string | null): NoteDraft {
  const d = id == null ? null : restoreDraft<NoteDraft>(keyOf(id));
  return {
    text: typeof d?.text === 'string' ? d.text : '',
    date: typeof d?.date === 'string' ? d.date : '',
    work: Array.isArray(d?.work) ? d.work : [],
    donePlanIds: Array.isArray(d?.donePlanIds) ? d.donePlanIds : [],
  };
}
/** Пишет снимок под клиентом `id` (null — не пишет); пустой текст стирает черновик. */
export function useNoteDraftAutosave(id: string | null, draft: NoteDraft) {
  // marks: без непустой строки черновик из одних отметок хранилище стирает.
  const marked = { ...draft, marks: draft.donePlanIds.join() };
  useDraftAutosave(keyOf(id), id == null ? EMPTY_NOTE_DRAFT : marked);
}

export const clearNoteDraft = (id: string) => {
  clearDraftAt(keyOf(id));
};

// Поля «Новой заметки» + их автосохранение; `load` — при смене клиента, `clear` — после сохранения.
export function useNoteDraftState(openClientIdRef: {
  readonly current: string | null;
}) {
  const [clientId, setClientId] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [date, setDate] = useState('');
  const [work, setWork] = useState<SessionWorkItem[]>([]);
  const [donePlanIds, setDonePlanIds] = useState<number[]>([]);
  useNoteDraftAutosave(clientId, { text, date, work, donePlanIds });
  const apply = (d: NoteDraft) => {
    setText(d.text);
    setDate(d.date);
    setWork(d.work);
    setDonePlanIds(d.donePlanIds);
  };
  return {
    text,
    setText,
    date,
    setDate,
    work,
    setWork,
    donePlanIds,
    setDonePlanIds,
    load() {
      setClientId(openClientIdRef.current);
      apply(restoreNoteDraft(openClientIdRef.current));
    },
    clear: () => apply(EMPTY_NOTE_DRAFT),
  };
}
