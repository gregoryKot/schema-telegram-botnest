import { hueStyle } from '../../lib/tone';
import { CLIENT_STATE_HUE, CLIENT_STATE_LEGEND } from './clientStateLook';

/** Что значит цвет плитки клиента: квадратик бумаги состояния и подпись. */
export function ClientStateLegend() {
  return (
    <ul className="tc-legend" aria-label="Цвет плитки">
      {CLIENT_STATE_LEGEND.map((l) => (
        <li key={l.state} style={hueStyle(CLIENT_STATE_HUE[l.state])}><i className="pp-paper" aria-hidden="true" />{l.label}</li>
      ))}
    </ul>
  );
}
