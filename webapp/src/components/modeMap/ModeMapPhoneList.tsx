import { useCallback, useEffect, useState } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError, type ModeMapMeta, type UserId } from '../../api';
import { Skeleton } from '../Skeleton';
import { MapSheets } from './MapSheets';
import { mapCardMeta } from './mapMeta';
import { LoadFailed, PhoneMapLoader } from './PhoneMapOpen';
import { SceneMap } from '../art/SceneMap';
import { ClientEmptyState } from '../therapist/ClientEmptyState';
import '../../styles/sheet-modemap.css';
import '../../styles/modemap-d.css';

const MapArt = () => <SceneMap />;

export const MODE_MAP_PHONE_NOTE = 'Править карты удобнее на компьютере или планшете. Здесь — посмотреть.';

// На телефоне карты только смотрят: список с превью, тап — просмотр (onPick: null — список; нет карты initialMapId — тоже список).
export function ModeMapPhoneList({ clientId, initialMapId, onPick, onOpenConcept }: { clientId: UserId; initialMapId?: number; onPick?: (id: number | null) => void; onOpenConcept: () => void }) {
  // Число фигур приходит в списке — карта целиком грузится только при открытии.
  const fetcher = useCallback(() => api.listModeMaps(clientId).catch((e: unknown) => {
    reportClientError({ message: 'mode map phone list: load failed', section: 'modeMap.phoneList', error: e }); throw e;
  }), [clientId]);
  const { data: maps, failed, retry } = useAsyncData<(ModeMapMeta & { nodeCount: number })[] | null>(fetcher, null);
  const [openId, setOpenId] = useState<number | null>(initialMapId ?? null);
  const open = (id: number | null) => { setOpenId(id); onPick?.(id); };
  const missing = !!maps && initialMapId !== undefined && !maps.some(m => m.id === initialMapId); // нет такой — показываем список
  useEffect(() => { if (missing) onPick?.(null); }, [missing]); // eslint-disable-line react-hooks/exhaustive-deps -- onPick не повторяется на каждый рендер

  if (openId !== null && !(missing && openId === initialMapId)) return <PhoneMapLoader mapId={openId} onBack={() => open(null)} />;
  if (failed) return <div className="mmd-phone"><LoadFailed onRetry={() => void retry()} /></div>;
  if (maps && maps.length === 0) return <div className="mmd-phone"><ClientEmptyState art={MapArt} title="Карты рисуют на компьютере" text="Схемы и режимы для них можно отметить здесь" action="Открыть концептуализацию" onAction={onOpenConcept} /></div>;
  return (
    <div className="mmd-phone">
      <p className="mmd-phone-note">{MODE_MAP_PHONE_NOTE}</p>
      {maps === null
        ? <div className="mm2-sheets" aria-hidden><Skeleton width={96} height={20} />{[0, 1].map(i => <Skeleton key={i} height={128} radius="var(--r-20)" />)}</div>
        : <MapSheets maps={maps} onPick={open}
          metaOf={id => { const m = maps.find(x => x.id === id); return m ? mapCardMeta(m.updatedAt, m.nodeCount) : ''; }} />}
    </div>
  );
}
