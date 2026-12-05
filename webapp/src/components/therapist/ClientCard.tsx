import type { TherapyClientSummary } from '../../api';
import { hueStyle } from '../../lib/tone';
import { ClientLetter } from '../art/ClientLetter';
import { clientState, CLIENT_STATE_HUE } from './clientStateLook';
import { tileLine } from './clientTileModel';
import { clientDisplayName } from '../../../../shared/src/therapy/clientInitials';

interface Props {
  client: TherapyClientSummary;
  today: string;
  onOpen: (client: TherapyClientSummary) => void;
}

// Плитка клиента языком Справочника: цвет бумаги — состояние (clientStateLook), знак — буква имени,
// имя и одна строка «когда встреча» (у молчащего — сначала сколько молчит). Плитка — кнопка целиком.
export function ClientCard({ client, today, onOpen }: Props) {
  const state = clientState(client);
  const name = clientDisplayName(client);
  const { alert, when } = tileLine(client, today);
  return (
    <button type="button" className="ds-list-row ds-list-row--hover gr-row pp-paper gr-row--paper tc-tile" data-state={state}
      style={hueStyle(CLIENT_STATE_HUE[state])} onClick={() => onOpen(client)}>
      <span className="gr-mark"><ClientLetter name={client.clientAlias || client.name || ''} className="tc-letter" /></span>
      <span className="ds-list-body">
        <span className="ds-list-title tc-name">{name}</span>
        <span className={alert ? 'tc-line tc-alert' : 'tc-line'}>
          {alert && <b>{alert}</b>}{alert && when && '\u00a0· '}{when}
        </span>
      </span>
    </button>
  );
}
