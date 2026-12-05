import { useEffect, useRef, useState } from 'react';
import { api, reportClientError, type ModeMapFull, type ModeMapListItem, type UserId } from '../../api';
import { Skeleton } from '../Skeleton';
import { ModeMapReadOnly } from '../ModeMapViewer';
import { MapSheets, OpenMapHead } from './MapSheets';
import { mapCardMeta } from './mapMeta';
import { useCanvasTop } from './useCanvasTop';
import { useTr } from '../../utils/addressForm';
import '../../styles/sheet-modemap.css';
import '../../styles/modemap-d.css';

export const MODE_MAP_PHONE_NOTE = 'Править карты удобнее на компьютере или планшете. Здесь — посмотреть.';

// Карты клиента на телефоне: правка на узком экране тесна (владелец 2026-11-05), поэтому список с превью —
// миниатюра, название, день правки и число фигур; тап открывает карту только для чтения.
export function ModeMapPhoneList({ clientId, initialMapId }: { clientId: UserId; initialMapId?: number }) {
  const [maps, setMaps] = useState<ModeMapListItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [openId, setOpenId] = useState<number | null>(initialMapId ?? null);
  useEffect(() => {
    let alive = true;
    // Число фигур приходит в списке — карта целиком грузится только при открытии.
    api.listModeMaps(clientId)
      .then(list => { if (alive) setMaps(list); })
      .catch(() => { if (!alive) return; setFailed(true); reportClientError({ message: 'mode map phone list: load failed', section: 'modeMap.phoneList' }); });
    return () => { alive = false; };
  }, [clientId]);

  if (openId !== null) return <PhoneMapLoader mapId={openId} onBack={() => setOpenId(null)} />;
  if (failed) return <LoadFailed />;
  if (maps && maps.length === 0) {
    return <p className="mmd-phone-note">Графических карт пока нет — их создают на компьютере или планшете.</p>;
  }
  return (
    <div className="mmd-phone">
      <p className="mmd-phone-note">{MODE_MAP_PHONE_NOTE}</p>
      {maps === null
        ? <div className="mm2-sheets" aria-hidden>{[0, 1].map(i => <Skeleton key={i} height={96} radius={16} />)}</div>
        : <MapSheets maps={maps} activeId={null} onPick={setOpenId}
          metaOf={id => { const m = maps.find(x => x.id === id); return m ? mapCardMeta(m.updatedAt, m.nodeCount) : ''; }} />}
    </div>
  );
}

function LoadFailed() {
  const tr = useTr();
  return <p role="alert" className="mmd-phone-note is-err">Не получилось загрузить карты. {tr('Обнови страницу.', 'Обновите страницу.')}</p>;
}

function PhoneMapLoader({ mapId, onBack }: { mapId: number; onBack: () => void }) {
  const [map, setMap] = useState<ModeMapFull | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    api.getModeMap(mapId)
      .then(m => { if (alive) setMap(m); })
      .catch(() => { if (!alive) return; setFailed(true); reportClientError({ message: 'mode map phone list: open failed', section: 'modeMap.phoneList' }); });
    return () => { alive = false; };
  }, [mapId]);
  if (failed) return <div><button type="button" className="mmd-phone-back" onClick={onBack}>← Все карты</button><LoadFailed /></div>;
  if (!map) return <div className="mm2-fill" aria-hidden><Skeleton height={320} radius={16} /></div>;
  return <PhoneMapView map={map} onBack={onBack} />;
}

function PhoneMapView({ map, onBack }: { map: ModeMapFull; onBack: () => void }) {
  const bodyRef = useRef<HTMLDivElement>(null);
  useCanvasTop(bodyRef);
  return (
    <div className="mm2-fill">
      <div className="mmd-phone-head">
        <button type="button" className="mmd-phone-back" onClick={onBack}>← Все карты</button>
        <OpenMapHead kind={map.kind} title={map.title} />
      </div>
      <div ref={bodyRef} className="mm2-body"><div className="mm2-view-body mmd-phone-canvas"><ModeMapReadOnly map={map} /></div></div>
    </div>
  );
}
