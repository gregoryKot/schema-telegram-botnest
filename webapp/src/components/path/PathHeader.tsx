import { Suspense, useState, type ReactNode } from 'react';
import { BackLabel } from '../NavGlyphs';
import { trackPath } from './usePathStep';
import { PathScreen } from './lazyPath';
import type { PathStep } from '../../../../shared/src/path/pathStep';
import '../../styles/path.css';

/** Верх экрана пути: «← Назад» и справа «Мой путь · N из 5» (открывает путь) или своя подпись `right`. */
export function PathHeader({ onBack, step, label = 'Назад', right, busy, fromPlan }: {
  onBack: () => void; step: PathStep | null; label?: string; right?: ReactNode; busy?: boolean; fromPlan?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="pt-head">
        <button type="button" className="ds-back" disabled={busy} onClick={onBack}><BackLabel>{label}</BackLabel></button>
        {right ?? (typeof step === 'number' && (
          <button type="button" className="pt-head-step pt-head-open" disabled={busy}
            onClick={() => { trackPath('path_screen'); setOpen(true); }}>Мой путь · {step} из 5</button>
        ))}
      </div>
      {open && <Suspense fallback={null}><PathScreen fromPlan={fromPlan} onClose={() => setOpen(false)} /></Suspense>}
    </>
  );
}
