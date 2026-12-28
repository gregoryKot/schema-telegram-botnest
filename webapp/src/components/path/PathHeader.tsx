import type { ReactNode } from 'react';
import { BackLabel } from '../NavGlyphs';
import type { PathStep } from '../../../../shared/src/path/pathStep';
import '../../styles/path.css';

/** Верх экрана пути: «← Назад» и справа «Мой путь · N из 5» (или своя подпись `right`). */
export function PathHeader({ onBack, step, label = 'Назад', right, busy }: {
  onBack: () => void; step: PathStep | null; label?: string; right?: ReactNode; busy?: boolean;
}) {
  return (
    <div className="pt-head">
      <button type="button" className="ds-back" disabled={busy} onClick={onBack}><BackLabel>{label}</BackLabel></button>
      {right ?? (typeof step === 'number' && <span className="pt-head-step">Мой путь · {step} из 5</span>)}
    </div>
  );
}
