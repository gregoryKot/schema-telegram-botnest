import { BackLabel } from '../NavGlyphs';
import type { PathStep } from '../../../../shared/src/path/pathStep';
import '../../styles/path.css';

/** Верх экрана пути: «← Назад» и «Мой путь · N из 5» (нет шага — справа пусто). */
export function PathHeader({ onBack, step }: { onBack: () => void; step: PathStep | null }) {
  return (
    <div className="pt-head">
      <button type="button" className="ds-back" onClick={onBack}><BackLabel>Назад</BackLabel></button>
      {typeof step === 'number' && <span className="pt-head-step">Мой путь · {step} из 5</span>}
    </div>
  );
}
