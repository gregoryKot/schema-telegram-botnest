import { useState } from 'react';
import type { TherapyClientSummary } from '../../../../api';
import { clientDisplayName } from '../../../../../../shared/src/therapy/clientInitials';
import { todayStr } from '../../../../utils/format';
import { SkeletonList } from '../../../Skeleton';
import { ScreenShareHidden } from '../../../appShell/ScreenShareHidden';
import { matchesRosterSearch, sortRoster } from '../../rosterOrder';

/**
 * Список клиентов терапевта с поиском (порядок и поиск — как в «Все клиенты») для листов справочника:
 * «Про клиента» и «Добавить клиенту». undefined — грузится, null — не пришёл; `sub` — строка под именем.
 */
export function ClientRosterPick({ clients, onPick, sub }: {
  clients: TherapyClientSummary[] | null | undefined; onPick: (c: TherapyClientSummary) => void; sub?: (c: TherapyClientSummary) => string | null;
}) {
  const [query, setQuery] = useState('');
  const shown = clients ? sortRoster(clients.filter((c) => matchesRosterSearch(c, query)), todayStr()) : [];
  return (
    <ScreenShareHidden stub>
    <div className="pa-block">
      <input
        className="ds-input ds-input--search" value={query} placeholder="Найти клиента" aria-label="Найти клиента"
        onChange={(e) => setQuery(e.target.value)}
      />
      {clients === undefined && <SkeletonList rows={3} height={44} />}
      {clients === null && <span className="tb-error" role="alert">Список клиентов не загрузился</span>}
      {clients?.length === 0 && <span className="ds-sub">Клиентов пока нет.</span>}
      {shown.map((c) => (
        <button key={c.telegramId} type="button" className="ds-list-row ds-list-row--hover ds-list-row--nav" onClick={() => onPick(c)}>
          <span className="ds-list-body">
            <span className="ds-list-title">{clientDisplayName(c)}</span>
            {sub?.(c) && <span className="ds-list-sub">{sub(c)}</span>}
          </span>
          <span className="ds-chev" aria-hidden="true" />
        </button>
      ))}
    </div>
    </ScreenShareHidden>
  );
}
