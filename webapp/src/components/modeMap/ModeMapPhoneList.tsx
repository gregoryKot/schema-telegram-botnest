import { useEffect, useState } from 'react';
import { api, reportClientError, type ModeMapMeta, type UserId } from '../../api';
import { Skeleton } from '../Skeleton';
import { MapSheets } from './MapSheets';
import { mapCardMeta } from './mapMeta';
import { LoadFailed, PhoneMapLoader } from './PhoneMapOpen';
import '../../styles/sheet-modemap.css';
import '../../styles/modemap-d.css';

export const MODE_MAP_PHONE_NOTE = 'Править карты удобнее на компьютере или планшете. Здесь — посмотреть.';

// Карты клиента на телефоне: правка на узком экране тесна (владелец 2026-11-05), поэтому список с превью —
// миниатюра, название, день правки и число фигур; тап открывает карту только для чтения (onPick: null — список; карты initialMapId нет — список).
export function ModeMapPhoneList({ clientId, initialMapId, onPick }: { clientId: UserId; initialMapId?: number; onPick?: (id: number | null) => void }) {
  const [maps, setMaps] = useState<(ModeMapMeta & { nodeCount: number })[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [openId, setOpenId] = useState<number | null>(initialMapId ?? null);
  const open = (id: number | null) => { setOpenId(id); onPick?.(id); };
  useEffect(() => {
    let alive = true;
    // Число фигур приходит в списке — карта целиком грузится только при открытии.
    api.listModeMaps(clientId)
      .then(list => { if (!alive) return; setMaps(list); if (initialMapId !== undefined && !list.some(m => m.id === initialMapId)) open(null); })
      .catch((e: unknown) => { if (!alive) return; setFailed(true); reportClientError({ message: 'mode map phone list: load failed', section: 'modeMap.phoneList', error: e }); });
    return () => { alive = false; };
  }, [clientId]); // eslint-disable-line react-hooks/exhaustive-deps -- initialMapId сверяется с первым списком

  if (openId !== null) return <PhoneMapLoader mapId={openId} onBack={() => open(null)} />;
  if (failed) return <LoadFailed />;
  if (maps && maps.length === 0) return <p className="mmd-phone-note">Графических карт пока нет — их создают на компьютере или планшете.</p>;
  return (
    <div className="mmd-phone">
      <p className="mmd-phone-note">{MODE_MAP_PHONE_NOTE}</p>
      {maps === null
        ? <div className="mm2-sheets" aria-hidden>{[0, 1].map(i => <Skeleton key={i} height={96} radius={16} />)}</div>
        : <MapSheets maps={maps} activeId={null} onPick={open}
          metaOf={id => { const m = maps.find(x => x.id === id); return m ? mapCardMeta(m.updatedAt, m.nodeCount) : ''; }} />}
    </div>
  );
}
