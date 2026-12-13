import { useState } from 'react';
import { clearDraftAt, saveDraftAt } from '../utils/drafts';
import { restoreDraft, useDraftAutosave } from '../utils/useDraftAutosave';
import type { UserId } from '../userId';
import type { SessionWorkItem } from './sessionWork/types';
import { clientCode } from './clientCodes';

// Черновик «Новой заметки» живёт в localStorage под клиентом: переживает закрытие листа и перезагрузку;
// стирается после сохранения, выход из аккаунта чистит всё (clearLocalData).
export interface NoteDraft {
  text: string;
  date: string;
  work: SessionWorkItem[];
  planIds: number[];
}

export const EMPTY_NOTE_DRAFT: NoteDraft = {
  text: '',
  date: '',
  work: [],
  planIds: [],
};
// Ключ — код карточки клиента (Т8, clientCodes.ts); до кода ключом был id (legacyKeyOf).
const keyOf = (id: UserId | null) =>
  `therapist_note_draft_${id == null ? 'none' : clientCode(id)}`;
const legacyKeyOf = (id: UserId) => `therapist_note_draft_${String(id)}`;

/** Черновик под кодом; нет — под старым ключом по id, и он переезжает под код (иначе всплыл бы после сохранения). */
function readNoteDraft(id: UserId): Partial<NoteDraft> | null {
  const own = restoreDraft<NoteDraft>(keyOf(id));
  if (own || keyOf(id) === legacyKeyOf(id)) return own;
  const old = restoreDraft<NoteDraft>(legacyKeyOf(id));
  if (old) {
    saveDraftAt(keyOf(id), old);
    clearDraftAt(legacyKeyOf(id));
  }
  return old;
}

/** Сохранённый черновик клиента или пустой; поля битого черновика — пустые. */
export function restoreNoteDraft(id: UserId | null): NoteDraft {
  const d = id == null ? null : readNoteDraft(id);
  return {
    text: typeof d?.text === 'string' ? d.text : '',
    date: typeof d?.date === 'string' ? d.date : '',
    work: Array.isArray(d?.work) ? d.work : [],
    planIds: Array.isArray(d?.planIds) ? d.planIds : [],
  };
}

/** Пишет снимок под клиентом `id` (null — не пишет); пустой текст стирает черновик. */
export function useNoteDraftAutosave(id: UserId | null, draft: NoteDraft) {
  useDraftAutosave(keyOf(id), id == null ? EMPTY_NOTE_DRAFT : draft);
}

export const clearNoteDraft = (id: UserId) => {
  clearDraftAt(keyOf(id));
  clearDraftAt(legacyKeyOf(id));
};

/** Поля «Новой заметки» + их автосохранение; `load` — при смене клиента, `clear` — после сохранения. */
export function useNoteDraftState(openClientIdRef: {
  readonly current: UserId | null;
}) {
  const [clientId, setClientId] = useState<UserId | null>(null);
  const [text, setText] = useState('');
  const [date, setDate] = useState('');
  const [work, setWork] = useState<SessionWorkItem[]>([]);
  const [planIds, setPlanIds] = useState<number[]>([]);
  useNoteDraftAutosave(clientId, { text, date, work, planIds });
  const apply = (d: NoteDraft) => {
    setText(d.text);
    setDate(d.date);
    setWork(d.work);
    setPlanIds(d.planIds);
  };
  return {
    text,
    setText,
    date,
    setDate,
    work,
    setWork,
    planIds,
    setPlanIds,
    load() {
      setClientId(openClientIdRef.current);
      apply(restoreNoteDraft(openClientIdRef.current));
    },
    clear: () => apply(EMPTY_NOTE_DRAFT),
  };
}
