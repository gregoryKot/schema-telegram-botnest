import { CLIENT_STATE_LEGEND } from './clientStateLook';

/** Что значит цвет плитки клиента: точка состояния и подпись. */
export function ClientStateLegend() {
  return (
    <ul className="tc-legend" aria-label="Цвет плитки">
      {CLIENT_STATE_LEGEND.map((l) => (
        <li key={l.state} data-state={l.state}><i aria-hidden="true" />{l.label}</li>
      ))}
    </ul>
  );
}
