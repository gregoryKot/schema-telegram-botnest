import { useState, type ReactNode } from 'react';
import { api } from '../../../api';
import { useSavingAction } from '../../../hooks/useSavingAction';
import { useTr } from '../../../utils/addressForm';
import { ConfirmDialog } from '../../ConfirmDialog';
import { forgetChildhoodDone } from '../../appShell/useBootstrapLoad';

/** Удаление колеса детства: сервер (терапевт перестаёт видеть), зеркало «пройдено», оценки хоста, затем выход с экрана. */
export function useChildhoodDelete(goBack: () => void, onReset?: () => void): { ask: () => void; dialog: ReactNode } {
  const tr = useTr();
  const [open, setOpen] = useState(false);
  const { saving, error, run, reset } = useSavingAction();
  async function remove() {
    if (!(await run(() => api.deleteChildhoodRatings()))) return;
    forgetChildhoodDone();
    onReset?.();
    goBack();
  }
  const dialog = open ? (
    <ConfirmDialog
      title="Удалить колесо детства?"
      message="Оценки пропадут везде, в том числе у терапевта, если он их видит. Вернуть нельзя, но колесо можно пройти заново."
      confirmLabel="Удалить"
      busyLabel="Удаляется…"
      busy={saving}
      error={error ? tr('Не удалось удалить. Попробуй ещё раз.', 'Не удалось удалить. Попробуйте ещё раз.') : undefined}
      onConfirm={remove}
      onCancel={() => { setOpen(false); reset(); }}
    />
  ) : null;
  return { ask: () => setOpen(true), dialog };
}
