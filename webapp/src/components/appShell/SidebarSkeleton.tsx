// Силуэт меню на первой загрузке (AppShellSkeleton). У терапевта это само меню (Sidebar) с плашками на местах имён:
// пункты, логотип и активный раздел известны до ответа. У клиента — шесть пунктов со знаком и карточка дня
// (на «Сегодня» её нет, как у меню). Свёрнутое — сразу полоской. Плашки — .skel тоном панели (.sb-skel, index.css).
import { Skeleton } from '../Skeleton';
import { RailHead, SidebarBrand } from './SidebarRail';
import { useSidebarCollapsed } from './sidebarCollapse';
import { Sidebar } from './Sidebar';
import { SkelName } from './SkelName';

/** Строка пункта: место знака 24×14 и подпись. */
function ItemBar({ width }: { width: number }) {
  return (
    <div className="sb-skel-item">
      <span className="skel sb-skel" style={{ width: 24, height: 14, borderRadius: 'var(--r-4)' }} />
      <SkelName w={width} />
    </div>
  );
}
const CLIENT_ITEMS = [64, 56, 72, 104, 64, 36];
const none = () => undefined;

const TherapistMenu = () => (
  <Sidebar items={[]} therapistMode userRole="CLIENT" wait inert therapistClients={[]} needs={[]} ratings={{}} displayName={null}
           onSwitchMode={none} onOpenTracker={none} onOpenSettings={none} onSearch={none} />
);

export function SidebarSkeleton({ therapist = false, today = false }: { therapist?: boolean; today?: boolean }) {
  const collapsed = useSidebarCollapsed();
  if (therapist) return <TherapistMenu />;
  if (collapsed) {
    return (
      <aside className="sidebar is-collapsed" aria-hidden="true">
        <RailHead />
        <div className="sb-nav">
          {CLIENT_ITEMS.map((_, i) => <span key={i} className="skel sb-skel sb-skel-rail" />)}
        </div>
        <div className="sb-foot-wrap"><span className="skel sb-skel sb-skel-avatar" /></div>
      </aside>
    );
  }
  return (
    <aside className="sidebar" aria-hidden="true">
      <SidebarBrand />
      <div className="sb-nav">{CLIENT_ITEMS.map((w, i) => <ItemBar key={i} width={w} />)}</div>
      <div className="sb-foot-wrap">
        {!today && <div className="pp-block pp-block--note sb-today sb-skel-today"><Skeleton width={72} height={11} /><Skeleton width={88} height={30} /></div>}
        <div className="sb-skel-item sb-skel-account"><span className="skel sb-skel sb-skel-avatar" /><SkelName w={96} /></div>
      </div>
    </aside>
  );
}
