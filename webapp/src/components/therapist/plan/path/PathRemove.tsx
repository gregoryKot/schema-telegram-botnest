import { useState } from 'react';
import { HistoryConfirmDialog } from '../../../HistoryConfirmDialog';
import { RowMenu, RowMenuItem } from '../../../RowMenu';
import type { PathState } from './usePath';

interface Props {
  path: PathState;
  /** Сервер снял с пунктов плана фазу (SetNull) — план перечитывается. */
  onRemoved: () => void;
  /** Диалог открыт: ошибка показывается в нём, а не под лентой. */
  onOpenChange: (open: boolean) => void;
}

/** «⋯» в строке статуса с «Удалить путь»: только через подтверждение, необратимо. */
export function PathRemove({ path, onRemoved, onOpenChange }: Props) {
  const [open, setOpen] = useState(false);
  const toggle = (next: boolean) => { setOpen(next); onOpenChange(next); };
  return (
    <>
      <RowMenu label="Ещё действия с путём" menuLabel="Действия с путём" busy={path.busy}>
        {(pick) => <RowMenuItem onClick={pick(() => { path.clearError(); toggle(true); })}>Удалить путь</RowMenuItem>}
      </RowMenu>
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
