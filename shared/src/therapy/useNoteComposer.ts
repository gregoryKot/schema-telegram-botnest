import { useState } from 'react';
import type { TherapistNote } from '../apiTypes';
import type { UserId } from '../userId';
import { sameId } from '../utils/sameId';
import { todayStr } from '../utils/format';
import { clearNoteDraft, useNoteDraftState } from './noteDraft';
import { useNotesPage } from './useNotesPage';
import { normalizeSessionWork } from './sessionWork/normalize';
import type { SessionWorkItem } from './sessionWork/types';

// «Новая заметка» по сессии у терапевта — одна механика на оба фронта (правило №3). Черновик (noteDraft.ts)
// подменяется сменой клиента; ответ после перехода в карточку другого клиента не попадает. Дата пустая — сегодня.

export interface NoteSenders {
  create: (
    clientId: UserId,
    date: string,
    text: string,
    work: SessionWorkItem[],
    planItemIds: number[],
  ) => Promise<TherapistNote>;
  remove: (noteId: number) => Promise<unknown>;
  /** Запись сохранена с пунктами «Что делали» — событие аналитики. */
  onWorkSaved?: (work: SessionWorkItem[]) => void;
}

export function useNoteComposer(
  openClientIdRef: { readonly current: UserId | null },
  send: NoteSenders,
) {
  const np = useNotesPage();
  const d = useNoteDraftState(openClientIdRef);
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteError, setNoteError] = useState('');
  const isOpen = (id: UserId | null): id is UserId =>
    id != null && sameId(openClientIdRef.current, id);

  function resetNotes() {
    np.resetNotesPage();
    setNoteError('');
    d.load();
    setNoteSaving(false);
  }

  async function addNote() {
    const clientId = openClientIdRef.current;
    const work = normalizeSessionWork(d.work);
    if (
      clientId == null ||
      (!d.text.trim() && work.length === 0 && d.planIds.length === 0)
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
        d.planIds,
      );
      if (work.length > 0) send.onWorkSaved?.(work);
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
    newNotePlanIds: d.planIds,
    setNewNotePlanIds: d.setPlanIds,
    noteSaving,
    noteError,
    setNoteError,
    addNote,
    removeNote,
  };
}
