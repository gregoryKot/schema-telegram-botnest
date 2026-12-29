// Силуэт меню на первой загрузке (AppShellSkeleton) — по форме того меню, что откроется: у клиента
// шесть пунктов со знаком и карточка дня, у терапевта переключатель режима, четыре пункта и строки
// клиентов (до 2026-11 терапевт видел клиентский силуэт: три пункта и плитку индекса). Карточки дня на
// «Сегодня» нет — как у меню (SidebarFoot: там тот же трекер на главной). Свёрнутое —
// сразу полоской, без прыжка. Плашки — .skel тоном панели (.sb-skel, index.css).
import { Skeleton } from '../Skeleton';
import { RailHead, SidebarBrand } from './SidebarRail';
import { useSidebarCollapsed } from './sidebarCollapse';

/** Строка пункта: место знака 24×14 и подпись. */
function ItemBar({ width, th }: { width: number; th?: boolean }) {
  return (
    <div className={th ? 'sb-skel-item sb-skel-item--th' : 'sb-skel-item'}>
      <span className="skel sb-skel" style={{ width: 24, height: 14, borderRadius: 'var(--r-4)' }} />
      <span className="skel sb-skel" style={{ width, height: 12, borderRadius: 'var(--r-8)' }} />
    </div>
  );
}
const CLIENT_ITEMS = [64, 56, 72, 104, 64, 36];
const THERAPIST_ITEMS = [64, 88, 72, 96];
const CLIENT_ROWS = [112, 96, 120, 88];

const Bar = ({ w, h }: { w: number; h: number }) => <span className="skel sb-skel" style={{ width: w, height: h, borderRadius: 'var(--r-8)' }} />;

/** Низ меню терапевта: «Показ экрана», профиль и два ряда ссылок — высотой настоящих (SidebarFoot). */
const TherapistFoot = () => (
  <>
    <div className="sb-share-place sb-skel-item"><Bar w={152} h={12} /></div>
    <div className="sb-foot">
      <div className="sb-skel-item sb-skel-person"><span className="skel sb-skel sb-skel-avatar" /><Bar w={96} h={12} /></div>
      <div className="sb-skel-links">{[62, 45, 35].map((w) => <Bar key={w} w={w} h={10} />)}</div>
      <div className="sb-skel-links">{[111, 39].map((w) => <Bar key={w} w={w} h={10} />)}</div>
    </div>
  </>
);

export function SidebarSkeleton({ therapist = false, today = false }: { therapist?: boolean; today?: boolean }) {
  const collapsed = useSidebarCollapsed();
  const items = therapist ? THERAPIST_ITEMS : CLIENT_ITEMS;
  if (collapsed) {
    return (
      <aside className="sidebar is-collapsed" aria-hidden="true">
        <RailHead />
        <div className="sb-nav">
          {items.map((_, i) => <span key={i} className="skel sb-skel sb-skel-rail" />)}
        </div>
        <div className="sb-foot-wrap"><span className="skel sb-skel sb-skel-avatar" /></div>
      </aside>
    );
  }
  return (
    <aside className="sidebar" aria-hidden="true">
      <SidebarBrand />
      {therapist && <Skeleton height={52} radius="var(--r-pill)" style={{ background: 'var(--field-bg)', flexShrink: 0 }} />}
      <div className="sb-nav">
        {items.map((w, i) => <ItemBar key={i} width={w} th={therapist} />)}
        {therapist && (
          <div className="sb-skel-clients sb-skel-clients--th">
            <div className="sb-skel-label"><Bar w={64} h={10} /></div>
            <Skeleton height={44} radius="var(--r-pill)" style={{ background: 'var(--field-bg)', marginBottom: 4 }} />
            {CLIENT_ROWS.map((w, i) => (
              <div key={i} className="sb-skel-item">
                <span className="skel sb-skel" style={{ width: 24, height: 24, borderRadius: '50%' }} />
                <span className="skel sb-skel" style={{ width: w, height: 11, borderRadius: 'var(--r-8)' }} />
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="sb-foot-wrap">
        {therapist && <TherapistFoot />}
        {!therapist && !today && <div className="pp-block pp-block--note sb-today sb-skel-today"><Skeleton width={72} height={11} /><Skeleton width={88} height={30} /></div>}
        {!therapist && <div className="sb-skel-item sb-skel-account"><span className="skel sb-skel sb-skel-avatar" /><Bar w={96} h={12} /></div>}
      </div>
    </aside>
  );
}
