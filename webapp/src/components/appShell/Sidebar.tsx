import { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import type { TherapyClientSummary } from '../../api';
import type { Need } from '../../types';
import { ModeSwitch } from './ModeSwitch';
import type { Section } from './navigation';
import { SidebarClients } from './SidebarClients';
import { useScreenShare } from './screenShareMode';
import { SidebarBrand, SidebarRail } from './SidebarRail';
import { useSidebarCollapsed } from './sidebarCollapse';
import { useNewTasksCount } from '../../sections/tasks/newTasks';
import { NavSign } from './NavSign';
import { SECTION_LOOK, THERAPIST_NAV, type TherapistNavItem } from './navLook';
import { SidebarFoot } from './SidebarFoot';
import { SidebarSearch } from './SidebarSearch';
import { readLocal } from '../../../../shared/src/utils/safeLocalStorage';
import { THERAPIST_MODE_KEY } from '../../utils/storageKeys';
import { menuClients, rememberMenu } from '../therapist/shapeMemory';

const itemClass = ({ isActive }: { isActive: boolean }) => `sb-item${isActive ? ' is-active' : ''}`;
const therapistLink = (i: TherapistNavItem) => (
  <NavLink key={i.to} to={i.to} end={i.end} className={itemClass}><NavSign sign={i.sign} /><span>{i.label}</span></NavLink>
);

interface Props {
  items: { id: Section; label: string }[];
  therapistMode: boolean;
  userRole: 'CLIENT' | 'THERAPIST';
  onSwitchMode: (on: boolean) => void;
  therapistClients: TherapyClientSummary[];
  needs: Need[];
  ratings: Record<string, number>;
  displayName: string | null;
  onOpenTracker: () => void;
  onOpenSettings: () => void;
  /** Роль и клиенты ещё в пути: их места держат плашки по прошлому разу. */
  wait?: boolean;
  /** Силуэт загрузки: то же меню, но не нажимается (SidebarSkeleton). */
  inert?: boolean;
  onSearch?: () => void; // «Перейти к…»: в кабинете терапевта поиск стоит в меню, верхней строки там нет
}

// Сайдбар десктопа — вынесен из AppShell.tsx (правило №10). На телефоне скрыт
// (index.css), там навигация — MobileNav. Свёрнутый — полоска со знаками (SidebarRail).
// Пункт меню — знак сущности раздела (navLook.ts) и подпись; неактивный знак тише, активный —
// в полную силу на плашке --panel-3. Карточка дня и подвал — SidebarFoot.
export function Sidebar({
  items, therapistMode, userRole, onSwitchMode, therapistClients,
  needs, ratings, displayName, onOpenTracker, onOpenSettings, onSearch, wait = false, inert,
}: Props) {
  const screenShare = useScreenShare();
  const collapsed = useSidebarCollapsed();
  const newTasks = useNewTasksCount(!therapistMode); // «Задания» лежат в «Ещё» (U2)
  const count = therapistClients.length;
  useEffect(() => { if (count > 0) rememberMenu(count); }, [count]);
  const waiting = wait && therapistMode ? menuClients() : 0;
  // Кто открыл кабинет, до профиля знает только прошлый вход: клиент переключателя не видит, место под него есть.
  const therapist = userRole === 'THERAPIST' || (wait && therapistMode && readLocal(THERAPIST_MODE_KEY) === '1');
  if (collapsed) return <SidebarRail items={items} therapistMode={therapistMode} displayName={displayName} clients={therapistClients} waiting={waiting} wait={wait} inert={inert} onSearch={onSearch} />;
  const { today, guide, clients } = THERAPIST_NAV;
  return (
    <aside className="sidebar" inert={inert}>
      <SidebarBrand menu={{ therapistMode }} />

      {therapist ? <ModeSwitch variant="sidebar" value={therapistMode} onChange={onSwitchMode} />
        : therapistMode && <div className="sb-mode-place" aria-hidden="true" />}

      <nav className="sb-nav">
        {therapistMode && onSearch && <SidebarSearch onSearch={onSearch} />}
        {!therapistMode && items.map(item => (
          <NavLink key={item.id} to={'/' + item.id} className={itemClass}>
            <NavSign sign={SECTION_LOOK[item.id].sign} />{item.label}
            {item.id === 'more' && newTasks > 0 && <span className="new-badge" aria-label={`новых заданий: ${newTasks}`}>{newTasks}</span>}
          </NavLink>
        ))}
        {therapistMode && (<>
          {/* «Справочник» — до клиентов: их список под «Все клиенты» бывает длинным. */}
          {[today, guide].map(therapistLink)}
          <NavLink to={clients.to} end className={itemClass}>
            <NavSign sign={clients.sign} /><span>{clients.label}</span>
            <span className="badge">{screenShare ? '' : therapistClients.length || ''}</span>
          </NavLink>
          {/* Клиенты — порядок, поиск и инициалы как в «Все клиенты» (appShell/SidebarClients). */}
          <SidebarClients clients={therapistClients} waiting={waiting} />
        </>)}
      </nav>

      <SidebarFoot therapistMode={therapistMode} userRole={therapist ? 'THERAPIST' : userRole} wait={wait} needs={needs} ratings={ratings}
                   displayName={displayName} hasClients={count > 0 || waiting > 0}
                   onOpenTracker={onOpenTracker} onOpenSettings={onOpenSettings} />
    </aside>
  );
}
