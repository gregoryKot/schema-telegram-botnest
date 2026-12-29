// Клиенты в сайдбаре кабинета. Порядок и поиск — те же, что у «Все клиенты»
// (therapist/rosterOrder: сначала ближайшие встречи, «е» находит «ё»),
// подпись и инициалы — общие clientDisplayName/clientAvatarInitials. QA 2026-11: сайдбар шёл в порядке сервера,
// искал по точной подстроке и резал имя slice(0, 2) («Анна Крылова» → «АН»).
// «Показ экрана» (screenShareMode) прячет имена и поиск; без клиентов прятать нечего — блока нет.
// Тумблер «Показа экрана» — в подвале меню (SidebarFoot): список идёт сразу под подписью «Клиенты».
import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import type { TherapyClientSummary } from '../../api';
import { todayStr } from '../../utils/format';
import { matchesRosterSearch, sortRoster } from '../therapist/rosterOrder';
import { clientAvatarInitials, clientDisplayName } from '../../../../shared/src/therapy/clientInitials';
import { clientRef } from '../../../../shared/src/utils/clientRef';
import { useScreenShare } from './screenShareMode';
import { Avatar } from '../Avatar';
import { SkelName } from './SkelName';

/** С какого числа клиентов в сайдбаре появляется поиск. */
const SEARCH_FROM = 5;

/** `waiting` — клиенты ещё в пути: столько строк было в прошлый раз. */
export function SidebarClients({ clients, waiting = 0 }: { clients: TherapyClientSummary[]; waiting?: number }) {
  const [search, setSearch] = useState('');
  const screenShare = useScreenShare();
  // В «Показе экрана» блока нет совсем: ни имён, ни подписи над пустым местом.
  const count = clients.length || waiting;
  if (count === 0 || screenShare) return null;
  // Местный день терапевта: с ним sortRoster сравнивает nextSession (его настенное время).
  const shown = sortRoster(clients.filter(c => matchesRosterSearch(c, search)), todayStr());
  return (
    <div className="sb-clients">
      <div className="sb-section-label">Клиенты</div>
      {count >= SEARCH_FROM && (
        <input className="sb-search" value={search} placeholder="Поиск клиента…" aria-label="Поиск клиента"
               onChange={e => setSearch(e.target.value)} />
      )}
      {clients.length === 0 && Array.from({ length: waiting }, (_, i) => (
        <div key={i} className="sb-item sb-client-item" aria-hidden="true"><span className="skel sb-skel sb-client-av sb-skel-av" /><SkelName w={[88, 48, 80, 40][i % 4]} /></div>
      ))}
      {shown.map(c => {
        const name = clientDisplayName(c);
        return (
          <NavLink key={c.urlCode} to={`/cabinet/${clientRef(c)}`}
                   className={({ isActive }) => `sb-item sb-client-item${isActive ? ' is-active' : ''}`}>
            <Avatar initials={clientAvatarInitials(c)} className="sb-client-av" />
            <span className="sb-client-name">{name}</span>
            {c.todayIndex != null && <span className="sb-active-dot" />}
          </NavLink>
        );
      })}
    </div>
  );
}
