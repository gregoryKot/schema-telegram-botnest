import type { ReactNode } from 'react';
import { useDialogA11y } from '../../../../../shared/src/utils/dialogA11y';

// Трап живёт, пока на экране шаги листа записи: мастера и выбор режима рисуются вместо листа,
// и при уходе к ним (и при закрытии) фокус возвращается на открыватель. Роль dialog — у листа.
export function QuickEntryFocusTrap({ children }: { children: ReactNode }) {
  const { ref } = useDialogA11y();
  return (
    <div ref={ref} tabIndex={-1} style={{ display: 'contents' }}>
      {children}
    </div>
  );
}
