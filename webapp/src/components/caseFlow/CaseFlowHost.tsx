// Поток «Что случилось» вместе с картой себя (flow ⇄ map) — один хост на три
// входа сайта: плитка «Что случилось» на /today (TodaySection), быстрое действие
// «+» / ⌘K (quickActions) и строка «Карта себя» в «Ещё» (start="map"). Связку «поток → карта → снова поток»
// держит только этот хост: у второго входа нет копии (правило «одна механика —
// один компонент»). Ленивые чанки: экраны открываются по тапу, а не при
// каждом заходе на раздел.
import { lazy, Suspense, useState } from 'react';
import { api } from '../../api';

const CaseFlowScreen = lazy(() => import('./CaseFlowScreen').then((m) => ({ default: m.CaseFlowScreen })));
const SelfMapOverlay = lazy(() => import('../selfMap/SelfMapOverlay').then((m) => ({ default: m.SelfMapOverlay })));

export type CaseFlowStart = 'flow' | 'map';

interface Props {
  start: CaseFlowStart;
  /** Потребность, с которой позвал трекер. */
  initialNeedId?: string;
  onClose: () => void;
  onOpenTracker: (needId?: string) => void;
  onOpenSchema: (opts?: { startTest?: boolean; tab?: 'needs' | 'schemas' | 'modes'; highlight?: string }) => void;
}

export function CaseFlowHost({ start, initialNeedId, onClose, onOpenTracker, onOpenSchema }: Props) {
  const [view, setView] = useState<CaseFlowStart>(start);
  return (
    <Suspense fallback={null}>
      {view === 'flow' ? (
        <CaseFlowScreen
          initialNeedId={initialNeedId}
          onSave={async (data) => { await api.createModeDiary(data); }}
          onSaveCard={async (body) => { await api.saveModeNote(body); }}
          onOpenMap={() => setView('map')}
          onOpenTracker={(id) => { onClose(); onOpenTracker(id); }}
          onClose={onClose}
        />
      ) : (
        <SelfMapOverlay
          onClose={onClose}
          onStartCase={() => setView('flow')}
          onOpenTracker={onOpenTracker}
          onOpenSchema={onOpenSchema}
        />
      )}
    </Suspense>
  );
}
