import type { ReactNode } from 'react';

/** Гаснущее сообщение о результате: регион смонтирован всегда, поэтому вставку в него диктор озвучивает.
 *  Срок показа — FLASH_OK_MS / FLASH_ERR_MS (shared/src/hooks/useTimedFlag). Пустой — вне потока. */
export function FlashNote({ on, tone = 'ok', className, children }: {
  on: boolean; tone?: 'ok' | 'err'; className: string; children: ReactNode;
}) {
  return <span aria-live={tone === 'err' ? 'assertive' : 'polite'} aria-atomic="true" className={on ? className : 'ds-vh'}>{on ? children : null}</span>;
}
