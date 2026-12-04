import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { api, reportClientError, type ModeMapFull, type UserId } from '../../api';
import { Skeleton } from '../Skeleton';
import { MMIcon } from '../modeMapIcons';
import { ModeMapReadOnly } from '../ModeMapViewer';
import { mapCardMeta, mapThumb } from './mapThumb';
import { useCanvasTop } from './useCanvasTop';
import { useTr } from '../../utils/addressForm';
import '../../styles/sheet-modemap.css';
import '../../styles/modemap-d.css';

export const MODE_MAP_PHONE_NOTE = 'Править карты удобнее на компьютере или планшете. Здесь — посмотреть.';

// Карты клиента на телефоне: правка на узком экране тесна (владелец 2026-11-05), поэтому список с превью —
// миниатюра, название, день правки и число фигур; тап открывает карту только для чтения.
export function ModeMapPhoneList({ clientId, initialMapId }: { clientId: UserId; initialMapId?: number }) {
  const tr = useTr();
  const [maps, setMaps] = useState<ModeMapFull[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [openId, setOpenId] = useState<number | null>(initialMapId ?? null);
  useEffect(() => {
    let alive = true;
    api.listModeMaps(clientId)
      .then(list => Promise.all(list.map(m => api.getModeMap(m.id))))
      .then(full => { if (alive) setMaps(full); })
      .catch(() => { if (!alive) return; setFailed(true); reportClientError({ message: 'mode map phone list: load failed', section: 'modeMap.phoneList' }); });
    return () => { alive = false; };
  }, [clientId]);

  const open = maps?.find(m => m.id === openId);
  if (open) return <PhoneMapView map={open} onBack={() => setOpenId(null)} />;
  if (failed) return <p role="alert" className="mmd-phone-note is-err">Не получилось загрузить карты. {tr('Обнови страницу.', 'Обновите страницу.')}</p>;
  if (maps && maps.length === 0) {
    return <p className="mmd-phone-note">Графических карт пока нет — их создают на компьютере или планшете.</p>;
  }
  return (
    <div className="mmd-phone">
      <p className="mmd-phone-note">{MODE_MAP_PHONE_NOTE}</p>
      {maps === null
        ? [0, 1].map(i => <div key={i} className="mmd-card" aria-hidden><Skeleton width={96} height={64} /><Skeleton width="55%" height={16} /></div>)
        : maps.map(m => (
          <button key={m.id} type="button" className="mmd-card" onClick={() => setOpenId(m.id)}>
            <span className="mmd-thumb" aria-hidden>
              {mapThumb(m.nodes).map(b => (
                <i key={b.id} className={b.hue === null ? 'is-plain' : undefined}
                  style={{ left: b.left, top: b.top, '--h': b.hue ?? undefined } as CSSProperties} />
              ))}
            </span>
            <span className="mmd-card-body">
              <span className="mmd-card-title">{m.title}</span>
              <span className="mmd-card-meta">{mapCardMeta(m.updatedAt, m.nodes.length)}</span>
            </span>
            <MMIcon name="caret" size={14} className="mmd-card-chev" />
          </button>
        ))}
    </div>
  );
}

function PhoneMapView({ map, onBack }: { map: ModeMapFull; onBack: () => void }) {
  const bodyRef = useRef<HTMLDivElement>(null);
  useCanvasTop(bodyRef);
  return (
    <div className="mm2-fill">
      <div className="mmd-phone-head">
        <button type="button" className="mmd-phone-back" onClick={onBack}>← Все карты</button>
        <span className="mmd-phone-title">{map.title}</span>
      </div>
      <div ref={bodyRef} className="mm2-body"><div className="mm2-view-body mmd-phone-canvas"><ModeMapReadOnly map={map} /></div></div>
    </div>
  );
}
