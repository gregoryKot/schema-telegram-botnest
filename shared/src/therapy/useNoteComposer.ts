import { useState } from 'react';
import type { TherapistNote } from '../apiTypes';
import { sameId } from '../utils/sameId';
import { todayStr } from '../utils/format';
import { clearNoteDraft, useNoteDraftState } from './noteDraft';
import { useNotesPage } from './useNotesPage';
import { normalizeSessionWork } from './sessionWork/normalize';
import type { SessionWorkItem } from './sessionWork/types';

// «Новая заметка» сессии: черновик (noteDraft.ts) меняется с клиентом, ответ в чужую карточку не попадает; дата пустая — сегодня.
export interface NoteSenders {
  create: (
    clientId: string,
    date: string,
    text: string,
    work: SessionWorkItem[],
    donePlanItemIds: number[],
  ) => Promise<TherapistNote>;
  remove: (noteId: number) => Promise<unknown>;
  /** Запись сохранена с пунктами «Что делали» — событие аналитики. */
  onWorkSaved?: (work: SessionWorkItem[]) => void;
}

export function useNoteComposer(
  openClientIdRef: { readonly current: string | null },
  send: NoteSenders,
) {
  const np = useNotesPage();
  const d = useNoteDraftState(openClientIdRef);
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteError, setNoteError] = useState('');
  const isOpen = (id: string | null): id is string =>
    id != null && sameId(openClientIdRef.current, id);

  function resetNotes() {
    np.resetNotesPage();
    setNoteError('');
    d.load();
    setNoteSaving(false);
  }

  /** `doneIds` — отметки дел, что есть в списке формы; `onSaved` — запись легла на сервер. */
  async function addNote(doneIds: number[] = [], onSaved?: () => void) {
    const clientId = openClientIdRef.current;
    const work = normalizeSessionWork(d.work);
    if (
      clientId == null ||
      (!d.text.trim() && work.length === 0 && doneIds.length === 0)
    )
      return;
    setNoteSaving(true);
    setNoteError('');
    try {
      const note = await send.create(
        clientId,
        d.date || todayStr(),
        d.text.trim(),
        work,
        doneIds,
      );
      if (work.length > 0) send.onWorkSaved?.(work);
      onSaved?.();
      if (!isOpen(clientId)) return clearNoteDraft(clientId); // сохранено, пока открыт другой
      np.onNoteSaved(note);
      d.clear();
    } catch {
      if (isOpen(clientId)) setNoteError('Не удалось сохранить заметку');
    } finally {
      if (isOpen(clientId)) setNoteSaving(false);
    }
  }

  /** true — заметка удалена на сервере. */
  async function removeNote(noteId: number): Promise<boolean> {
    const clientId = openClientIdRef.current;
    try {
      await send.remove(noteId);
      if (isOpen(clientId)) np.onNoteDeleted(noteId);
      return true;
    } catch {
      if (isOpen(clientId)) setNoteError('Не удалось удалить заметку');
      return false;
    }
  }

  return {
    notesPage: np.notesPage,
    setNotesPage: np.setNotesPage,
    resetNotesPage: np.resetNotesPage,
    resetNotes,
    newNoteText: d.text,
    setNewNoteText: d.setText,
    newNoteDate: d.date,
    setNewNoteDate: d.setDate,
    newNoteWork: d.work,
    setNewNoteWork: d.setWork,
    newNoteDonePlanIds: d.donePlanIds,
    setNewNoteDonePlanIds: d.setDonePlanIds,
    noteSaving,
    noteError,
    setNoteError,
    addNote,
    removeNote,
  };
}
