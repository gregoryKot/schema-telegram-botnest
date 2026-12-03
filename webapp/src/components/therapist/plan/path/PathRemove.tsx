import { useState } from 'react';
import { HistoryConfirmDialog } from '../../../HistoryConfirmDialog';
import type { PathState } from './usePath';

interface Props {
  path: PathState;
  /** Сервер снял с пунктов плана фазу (SetNull) — план перечитывается. */
  onRemoved: () => void;
  /** Диалог открыт: ошибка показывается в нём, а не под лентой. */
  onOpenChange: (open: boolean) => void;
}

/** «Удалить путь» под лентой: только через подтверждение, необратимо. */
export function PathRemove({ path, onRemoved, onOpenChange }: Props) {
  const [open, setOpen] = useState(false);
  const toggle = (next: boolean) => { setOpen(next); onOpenChange(next); };
  return (
    <>
      <div>
        <button type="button" className="ds-btn ds-btn--sm ds-btn--secondary ph-quiet" disabled={path.busy} onClick={() => { path.clearError(); toggle(true); }}>Удалить путь</button>
      </div>
      {open && (
        <HistoryConfirmDialog
          title="Удалить путь?"
          message="Это нельзя отменить: пропадут все фазы с их сроками, заметками и отмеченными критериями. Пункты плана останутся в плане, без фазы."
          confirmLabel="Удалить" busyLabel="Удаляю…"
          busy={path.busy} error={path.error}
          run={() => path.removePath().then((ok) => { if (ok) onRemoved(); return ok; })}
          onCancel={() => toggle(false)}
        />
      )}
    </>
  );
}
