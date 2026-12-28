import { useState } from 'react';
import type { Need } from '../types';
import { CaseFlowHost } from '../components/caseFlow/CaseFlowHost';
import { WhySheet } from '../components/WhySheet';
import { FirstRunTour } from '../components/tour/FirstRunTour';
import '../styles/client-today.css';
import { HomeTiles } from './today/HomeTiles';
import { useTodayData } from './today/useTodayData';
import { useWhySheet } from './today/useWhySheet';
import { trackHomeTile } from './today/trackHomeTile';
import { TodayHead } from './today/TodayHead';
import { trackerSummary, trackerTileMeta, caseTileMeta, diaryTileMeta, diaryEntriesToday } from './today/todayFeedModel';
import { QuickEntrySheet } from '../components/diary/QuickEntrySheet';
import { hasNewOnMap, markMapSeen, readMapSeen } from './today/mapSeen';
import { useTodayTaskLayer, type TaskScreens } from './today/useTodayTaskLayer';
import { useTodayPath } from './today/useTodayPath';

interface Props extends TaskScreens {
  needs: Need[];
  ratings: Record<string, number>;
  onOpenSchema: (opts?: { startTest?: boolean; tab?: 'needs'|'schemas'|'modes'; highlight?: string }) => void;
  onOpenTracker: (needId?: string) => void;
  refreshKey?: number; onSearch?: () => void;
}

// Главная «Сегодня» (docs/design/CLIENT_SIMPLE_2026-10.md): три действия, при открытом задании терапевта над ними его карточка.
export function TodaySection({ needs, ratings, onOpenSchema, onOpenTracker, refreshKey, onSearch, ...screens }: Props) {
  const data = useTodayData(refreshKey);
  const { profile, feed, casesToday, lastAt, diariesLoaded, reloadDiaries, modeEntries } = data;
  const [caseOpen, setCaseOpen] = useState<false | 'flow' | 'map'>(false);
  const [mapSeen, setMapSeen] = useState(readMapSeen);
  const seeMap = () => { markMapSeen(); setMapSeen(readMapSeen()); };
  const [quickOpen, setQuickOpen] = useState(false);
  const todo = useTodayTaskLayer(screens, { refreshKey, onOpenTracker, reloadDiaries });
  const path = useTodayPath({
    refreshKey, hidden: !!todo.card,
    onTracker: () => onOpenTracker(), onCase: () => setCaseOpen('flow'), onMap: () => setCaseOpen('map'),
  });

  const tracker = trackerSummary(needs.map(n => n.id), ratings);
  const why = useWhySheet({
    ready: profile !== null && diariesLoaded && todo.loaded,
    hasHistory: tracker.filled > 0 || lastAt !== null,
  });

  return (
    <div className="ds-page ds-page--fit ct-page">
      <TodayHead firstName={profile?.name?.split(' ')[0] ?? ''} onWhy={why.open} onSearch={onSearch}
        mapNew={hasNewOnMap(modeEntries, mapSeen)}
        onMap={() => { trackHomeTile('selfmap'); seeMap(); setCaseOpen('map'); }} />

      <HomeTiles
        ratings={ratings}
        tracker={tracker}
        trackerMeta={trackerTileMeta(tracker, todo.shown)}
        caseMeta={caseTileMeta(casesToday)}
        diaryMeta={diaryTileMeta(diariesLoaded, diaryEntriesToday(feed), lastAt, todo.shortMeta)}
        task={todo.card}
        path={path.card}
        nextCase={path.shown && path.step === 2}
        firstEver={path.firstEver}
        onTracker={() => { trackHomeTile('tracker'); onOpenTracker(); }}
        onCase={() => { trackHomeTile('case'); setCaseOpen('flow'); }}
        onDiary={() => { trackHomeTile('diary'); setQuickOpen(true); }}
      />
      {todo.layers}
      {path.layer}
      {quickOpen && <QuickEntrySheet onClose={() => setQuickOpen(false)} onSaved={() => { reloadDiaries(); void path.reload(); }} />}
      {why.mode && <FirstRunTour auto={why.mode === 'auto'} onClose={why.close} />}
      {why.sheet && <WhySheet onClose={why.closeSheet} />}
      {caseOpen && (
        <CaseFlowHost
          start={caseOpen}
          onClose={() => { if (caseOpen === 'map') seeMap(); setCaseOpen(false); reloadDiaries(); void path.reload(); }}
          onOpenTracker={onOpenTracker}
          onOpenSchema={onOpenSchema}
        />
      )}
    </div>
  );
}
