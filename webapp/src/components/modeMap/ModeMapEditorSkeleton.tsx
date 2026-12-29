// Силуэт «Карт»: полоса карт, палитра и холст прошлого раза; впервые — то, что на экране есть всегда. На телефоне — тихая плитка.
// Один на вкладку карточки, список карт и открытие карты (ModeMapSelector): вид меняется один раз.
import { Skeleton } from '../Skeleton';
import { Ghost } from '../therapist/Ghost';
import { shapeOf } from '../therapist/shapeMemory';
import { NeutralTile } from '../therapist/PageSkeletonParts';
import '../../styles/client-tab-skeleton.css';

const TOOLS = [40, 40, 0, 40, 40, 40, 40, 0, 40, 0, 40, 40];
const ZOOM = [40, 56, 40, 40];
/** Ряд кнопок панели; 0 — черта между группами. */
const Buttons = ({ widths }: { widths: number[] }) => widths.map((w, i) => (w ? <Skeleton key={i} width={w} height={40} radius="var(--r-pill)" /> : <i key={i} className="sks-map-sep" />));

/** `top` — полоса карт: при смене карты на экране уже стоит настоящая. */
export function ModeMapEditorSkeleton({ top = true }: { top?: boolean }) {
  if (top && shapeOf('page')) return <Ghost part="page" />; // карт не было или это телефон
  return (
    <div className="sks-map" data-testid="mm-skeleton" aria-hidden inert>
      {top && (
        <Ghost part="mapTop" className="sks-map-was">
          <div className="sks-map-top"><Skeleton width={278} height={44} radius="var(--r-pill)" /><span className="ds-btn ds-btn--quiet"><span>+</span> Новая карта</span></div>
        </Ghost>
      )}
      <Ghost part="map" className="sks-map-was sks-map-was--work">
        <div className="sks-map-work">
          <div className="sks-map-pal">
            <div className="sks-map-find"><span className="ds-input ds-input--search">Режим или схема…</span><Skeleton width={40} height={40} radius="var(--r-pill)" /></div>
            {['Режимы', 'Схемы', 'Фигуры', 'Все режимы и схемы'].map((name) => <div key={name} className="sks-map-row">{name}</div>)}
          </div>
          <div className="sks-map-canvas">
            <div className="sks-map-status"><Skeleton width={140} height={12} /></div>
            <div className="sks-map-bar"><Buttons widths={TOOLS} /></div>
            <div className="sks-map-bar sks-map-bar--zoom"><Buttons widths={ZOOM} /></div>
          </div>
        </div>
      </Ghost>
      <div className="sks-map-phone"><NeutralTile /></div>
    </div>
  );
}
