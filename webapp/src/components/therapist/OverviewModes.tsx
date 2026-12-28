import { sheetVars } from '../../../../shared/src/theme/paperSheet';
import { SignArt } from '../art/SignArt';
import type { RecallMode } from './overviewRecallModel';

/** Режимы концептуализации знаками; нет ни одного — плитки нет. */
export function OverviewModes({ modes, onMode }: { modes: readonly RecallMode[]; onMode: () => void }) {
  if (modes.length === 0) return null;
  return (
    <li className="ds-card ds-card--tile">
      <h2>{modes.length > 1 ? 'Режимы' : 'Режим'}</h2>
      <ul className="ov-modes" aria-label="Режимы">
        {modes.map((m) => (
          <li key={m.id}>
            <button type="button" className="ov-mode" onClick={onMode}>
              <span className="pp-paper ov-mode-sign" style={sheetVars(m.hue) as React.CSSProperties}><SignArt sign={m.sign} size="row" /></span>
              <span className="ov-mode-name">{m.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </li>
  );
}
