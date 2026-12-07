import type { ReactNode } from 'react';
import { useDialogA11y } from '../../../shared/src/utils/dialogA11y';

// Трап полноэкранного листа: Tab по кругу внутри, при размонтировании фокус — на открыватель. Ставится
// внутрь компонента с useHistorySheet (слой ребёнка выше — dialogStack); Escape закрывает лист.
// Корень каждой ветки рендера — FocusTrap: один экземпляр на смену шагов, открыватель не теряется.
export function FocusTrap({ label, children }: { label?: string; children: ReactNode }) {
  const { ref } = useDialogA11y();
  const role = label ? { role: 'dialog', 'aria-modal': true, 'aria-label': label } : {};
  return (
    <div ref={ref} tabIndex={-1} style={{ display: 'contents' }} {...role}>
      {children}
    </div>
  );
}
