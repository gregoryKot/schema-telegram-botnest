import { useState } from 'react';
import { api } from '../api';
import { useTr } from '../utils/addressForm';
import { HistoryConfirmDialog } from './HistoryConfirmDialog';

// «Удалить заметку» дня с подтверждением; сервер и кэш («Мой путь») — api.deleteNote.
export function NoteDeleteButton({ date, onDeleted }: { date: string; onDeleted: () => void }) {
  const tr = useTr();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  // false — диалог остаётся с ошибкой; true — закрывается и лист следом.
  async function run(): Promise<boolean> {
    setFailed(false);
    try {
      await api.deleteNote(date);
      onDeleted();
      return true;
    } catch {
      setFailed(true);
      return false;
    }
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="ds-btn ds-btn--secondary sd-note-delete">
        Удалить заметку
      </button>
      {open && (
        <HistoryConfirmDialog
          title="Удалить заметку?"
          message="Запись за этот день исчезнет и из дневника, и из «Моего пути». Вернуть её не получится."
          confirmLabel="Удалить" busyLabel="…"
          error={failed ? tr('Не удалось удалить. Попробуй ещё раз.', 'Не удалось удалить. Попробуйте ещё раз.') : undefined}
          run={run} onCancel={() => setOpen(false)}
        />
      )}
    </>
  );
}
