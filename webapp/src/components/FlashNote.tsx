import { useEffect, useState, type ReactNode } from 'react';
import '../styles/cabinet.css';

/** Столько длится уход (.flash-note.is-leaving в cabinet.css). */
export const FLASH_EXIT_MS = 150;

/** Гаснущее сообщение о результате: регион смонтирован всегда, поэтому вставку в него диктор озвучивает.
 *  Срок показа — FLASH_OK_MS / FLASH_ERR_MS (shared/src/hooks/useTimedFlag). Пустой — вне потока.
 *  Погашенный ещё FLASH_EXIT_MS держит текст — ему есть из чего уйти. */
export function FlashNote({ on, tone = 'ok', className, children }: {
  on: boolean; tone?: 'ok' | 'err'; className: string; children: ReactNode;
}) {
  const [was, setWas] = useState(on);
  const [leaving, setLeaving] = useState(false);
  if (was !== on) { setWas(on); setLeaving(!on); }
  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => setLeaving(false), FLASH_EXIT_MS);
    return () => clearTimeout(t);
  }, [leaving]);
  const shown = on || leaving;
  return (
    <span aria-live={tone === 'err' ? 'assertive' : 'polite'} aria-atomic="true"
      className={shown ? `${className} flash-note${on ? '' : ' is-leaving'}` : 'ds-vh'}>{shown ? children : null}</span>
  );
}
