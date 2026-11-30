import { clearDraftAt } from '../utils/drafts';
import { restoreDraft, useDraftAutosave } from '../utils/useDraftAutosave';
import type { UserId } from '../userId';
import type { SessionWorkItem } from './sessionWork/types';

// Черновик «Новой заметки» живёт в localStorage под клиентом: переживает закрытие листа и перезагрузку;
// стирается после сохранения, выход из аккаунта чистит всё (clearLocalData).
export interface NoteDraft {
  text: string;
  date: string;
  work: SessionWorkItem[];
  planIds: number[];
}

export const EMPTY_NOTE_DRAFT: NoteDraft = { text: '', date: '', work: [], planIds: [] };
const keyOf = (id: UserId | null) => `therapist_note_draft_${id ?? 'none'}`;

/** Сохранённый черновик клиента или пустой; поля битого черновика — пустые. */
export function restoreNoteDraft(id: UserId | null): NoteDraft {
  const d = id == null ? null : restoreDraft<NoteDraft>(keyOf(id));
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

export const clearNoteDraft = (id: UserId) => clearDraftAt(keyOf(id));
