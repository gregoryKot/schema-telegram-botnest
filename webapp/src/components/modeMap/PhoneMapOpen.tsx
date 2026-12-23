import { useCallback, useRef } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError, type ModeMapFull } from '../../api';
import { Skeleton } from '../Skeleton';
import { ModeMapReadOnly } from '../ModeMapViewer';
import { OpenMapHead } from './MapSheets';
import { useCanvasTop } from './useCanvasTop';
import { useTr } from '../../utils/addressForm';

// Открытая карта в телефонном списке: грузится целиком только по тапу, только для чтения.
export function LoadFailed() {
  const tr = useTr();
  return <p role="alert" className="mmd-phone-note is-err">Не получилось загрузить карты. {tr('Обнови страницу.', 'Обновите страницу.')}</p>;
}

export function PhoneMapLoader({ mapId, onBack }: { mapId: number; onBack: () => void }) {
  const fetcher = useCallback(() => api.getModeMap(mapId).catch((e: unknown) => {
    reportClientError({ message: 'mode map phone list: open failed', section: 'modeMap.phoneList', error: e }); throw e;
  }), [mapId]);
  const { data: map, failed } = useAsyncData<ModeMapFull | null>(fetcher, null);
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
