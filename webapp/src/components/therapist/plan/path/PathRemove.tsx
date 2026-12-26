import { HistoryConfirmDialog } from '../../../HistoryConfirmDialog';
import type { PathState } from './usePath';

interface Props {
  path: PathState;
  /** Сервер снял с пунктов плана фазу (SetNull) — план перечитывается. */
  onRemoved: () => void;
  onClose: () => void;
}

/** «Удалить путь» из «···»: только через подтверждение, необратимо. */
export function PathRemove({ path, onRemoved, onClose }: Props) {
  return (
    <HistoryConfirmDialog
      title="Удалить путь?"
      message="Это нельзя отменить: пропадут все фазы с их сроками, заметками и отмеченными критериями. Пункты плана останутся в плане, без фазы."
      confirmLabel="Удалить" busyLabel="Удаляю…"
      busy={path.busy} error={path.error}
      run={() => path.removePath().then((ok) => { if (ok) onRemoved(); return ok; })}
      onCancel={onClose}
    />
  );
}
