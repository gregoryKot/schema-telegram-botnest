// Оверлей выбранного быстрого действия «плюса» (дневники, разбор случая,
// дыхание/заземление/«Стоп»). Состояние хранит useOverlays (quickAction), чтобы
// «+» и ⌘K открывали одно и то же. Всё ленивое: чанки грузятся по тапу.
import { lazy, Suspense } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError } from '../../api';
import { diaryToday } from '../../../../shared/src/diary/diaryDay';
import { CaseFlowHost } from '../caseFlow/CaseFlowHost';
import { QuickPracticeSheet } from '../practice/QuickPracticeSheet';
import type { OverlayQuickActionId } from './quickActionRouting';

const SchemaEntrySheet = lazy(() => import('../diary/SchemaEntrySheet').then((m) => ({ default: m.SchemaEntrySheet })));
const ModeEntrySheet = lazy(() => import('../diary/ModeEntrySheet').then((m) => ({ default: m.ModeEntrySheet })));
const GratitudeEntrySheet = lazy(() => import('../diary/GratitudeEntrySheet').then((m) => ({ default: m.GratitudeEntrySheet })));

interface Props {
  active: OverlayQuickActionId | null;
  /** Для разбора, позванного трекером. */
  caseNeedId?: string;
  onClose: () => void;
  onOpenTracker: (needId?: string) => void;
  onOpenSchema: React.ComponentProps<typeof CaseFlowHost>['onOpenSchema'];
}

const fetchActiveSchemaIds = () => api.getProfile().then((p) => p.ysq.activeSchemaIds)
  .catch((e: unknown) => { reportClientError({ message: 'quick schema entry: профиль не загрузился', section: 'quickActions', error: e }); throw e; });

function QuickSchemaEntry({ onClose }: { onClose: () => void }) {
  const { data: activeSchemaIds } = useAsyncData<string[] | undefined>(fetchActiveSchemaIds, undefined);
  return (
    <SchemaEntrySheet
      activeSchemaIds={activeSchemaIds}
      onClose={onClose}
      onSave={async (data) => { await api.createSchemaDiary(data); }}
    />
  );
}

export function QuickActionOverlays({ active, caseNeedId, ...rest }: Props) {
  if (active === null) return null;
  const { onClose } = rest;
  switch (active) {
    case 'case':
      return <CaseFlowHost start="flow" initialNeedId={caseNeedId} {...rest} />;
    case 'diary_schema':
      return <Suspense fallback={null}><QuickSchemaEntry onClose={onClose} /></Suspense>;
    case 'diary_mode':
      return (
        <Suspense fallback={null}>
          <ModeEntrySheet onClose={onClose} onSave={async (data) => { await api.createModeDiary(data); }} />
        </Suspense>
      );
    case 'diary_gratitude':
      return (
        <Suspense fallback={null}>
          <GratitudeEntrySheet
            onClose={onClose}
            date={diaryToday() /* день человека, не UTC: в 00:10 по Москве UTC ещё вчера */}
            onSave={async (date, items, base) => { await api.createGratitudeDiary(date, items, base); }}
          />
        </Suspense>
      );
    case 'breathing':
    case 'grounding':
    case 'stop':
      return <QuickPracticeSheet id={active} onClose={onClose} />;
    default: {
      const _exhaustive: never = active;
      return _exhaustive;
    }
  }
}
