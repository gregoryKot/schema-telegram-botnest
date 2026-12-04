import { PAPER_HUE } from '../../../../../../shared/src/theme/signKeys';
import { hueStyle } from '../../../../lib/tone';
import type { PhaseRow } from './pathView';

/** Полоса фаз над лентой: точки и названия, пройденные — серые, текущая — цветная; на телефоне подписана только текущая. */
export function PathRoad({ rows }: { rows: PhaseRow[] }) {
  if (rows.length < 2) return null;
  return (
    <ol className="ph-road" aria-label="Фазы пути" style={hueStyle(PAPER_HUE.rose)}>
      {rows.map((r) => (
        <li key={r.phase.id} className={`ph-road-st${r.done ? ' is-done' : ''}${r.current ? ' is-now' : ''}`} aria-current={r.current ? 'step' : undefined}>
          <i aria-hidden />
          <span title={r.phase.name}>{r.phase.name}</span>
        </li>
      ))}
    </ol>
  );
}
