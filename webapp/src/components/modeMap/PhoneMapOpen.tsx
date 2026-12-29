import { useCallback, useRef } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError, type ModeMapFull } from '../../api';
import { Skeleton } from '../Skeleton';
import { PaperAlert } from '../paper/PaperAlert';
import { ModeMapReadOnly } from '../ModeMapViewer';
import { GlyphArrowLeft } from '../exercises/ExScreen';
import { useCanvasTop } from './useCanvasTop';
import { useTr } from '../../utils/addressForm';

// Открытая карта телефонного списка: грузится по тапу, только для чтения.
export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  const tr = useTr();
  return <PaperAlert title="Карты не загрузились." text={tr('Проверь связь и нажми «Повторить».', 'Проверьте связь и нажмите «Повторить».')} onRetry={onRetry} />;
}

export function PhoneMapLoader({ mapId, onBack }: { mapId: number; onBack: () => void }) {
  const fetcher = useCallback(() => api.getModeMap(mapId).catch((e: unknown) => {
    reportClientError({ message: 'mode map phone list: open failed', section: 'modeMap.phoneList', error: e }); throw e;
  }), [mapId]);
  const { data: map, failed, retry } = useAsyncData<ModeMapFull | null>(fetcher, null);
  if (failed) return <div className="mmd-phone"><button type="button" className="ds-back" onClick={onBack}><GlyphArrowLeft /> Все карты</button><LoadFailed onRetry={() => void retry()} /></div>;
  if (!map) return <div className="mm2-fill" aria-hidden><Skeleton height={320} radius={16} /></div>;
  return <PhoneMapView map={map} onBack={onBack} />;
}

function PhoneMapView({ map, onBack }: { map: ModeMapFull; onBack: () => void }) {
  const bodyRef = useRef<HTMLDivElement>(null);
  useCanvasTop(bodyRef);
  return (
    <div className="mm2-fill">
      <div className="mmd-phone-head">
        <button type="button" className="ds-back" onClick={onBack}><GlyphArrowLeft /> Все карты</button>
        <h3 className="mmd-phone-name">{map.title}</h3>
      </div>
      <div ref={bodyRef} className="mm2-body"><div className="mm2-view-body mmd-phone-canvas"><ModeMapReadOnly map={map} fitAll /></div></div>
    </div>
  );
}
