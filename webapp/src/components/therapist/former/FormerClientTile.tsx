import { ClientLetter } from '../../art/ClientLetter';
import { hueStyle } from '../../../lib/tone';
import type { FormerClient } from '../../../../../shared/src/apiTypes';
import { endedLabel, formerName } from './formerClientsModel';
import { FORMER_LOOK } from '../cabinetLook';

// Плитка бывшего клиента — как плитка «Всех клиентов» (буква имени), на сливе архива в полную силу.
export function FormerClientTile({ client, onOpen }: { client: FormerClient; onOpen: (c: FormerClient) => void }) {
  const name = formerName(client);
  return (
    <button type="button" className="ds-list-row ds-list-row--hover gr-row pp-paper gr-row--paper tc-tile"
      style={hueStyle(FORMER_LOOK.hue)} onClick={() => onOpen(client)}>
      <span className="gr-mark"><ClientLetter name={name} className="tc-letter" /></span>
      <span className="ds-list-body">
        <span className="ds-list-title tc-name">{name}</span>
        <span className="tc-line">{endedLabel(client.endedAt)}</span>
      </span>
    </button>
  );
}
