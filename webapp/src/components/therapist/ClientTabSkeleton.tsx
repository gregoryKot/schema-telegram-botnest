// Силуэт вкладки карточки клиента на местах готового экрана: один на оболочку, список и данные карточки.
// Стили — client-tab-skeleton.css (грузится с оболочкой). Сверка с экраном — e2e-browser/skeleton-match.spec.ts.
import { Skeleton } from '../Skeleton';
import type { ClientTab } from './clientSheetTypes';
import { OverviewSkeleton } from './CardSkeleton';
import { ConceptTabSkeleton } from './ConceptTabSkeleton';
import { PlanSkeleton } from './plan/PlanSkeleton';
import { ModeMapEditorSkeleton } from '../modeMap/ModeMapEditorSkeleton';
import { times, TabHead, TextLine } from './TabSkeletonParts';

const Sessions = () => (
  <div className="sks-tab sks-tab--sessions">
    <div className="sks-tab-col">
      <TabHead w={146} meta={120} />
      <div className="sks-note">
        <Skeleton className="sks-note-field" height="auto" radius="var(--r-16)" />
        <div className="sks-note-done">
          <TextLine w={88} h={20} />
          <Skeleton height={50} radius="var(--r-16)" />
          <TextLine w={160} h={46} />
        </div>
        <TextLine w="min(80%, 320px)" h={20} />
        <div className="sks-tab-foot"><TextLine w={110} h={46} /><Skeleton className="sks-note-save" width="auto" height={52} radius="var(--r-pill)" /></div>
      </div>
    </div>
    <div className="sks-tab-col">
      <TabHead w={171} />
      <div>{times(3).map((i) => <div key={i} className="sks-tab-row sks-tab-row--past"><Skeleton width={56} height={16} /><Skeleton width={i ? '36%' : '64%'} height={16} /></div>)}</div>
    </div>
  </div>
);

const Tasks = () => (
  <div className="sks-tab sks-tab--tasks">
    <div className="sks-tab-col">
      <TabHead w={85} />
      <div>{times(5).map((i) => (
        <div key={i} className="sks-tab-row sks-tab-row--task">
          <Skeleton width={44} height={44} radius="var(--r-12)" />
          <div className="sks-tab-text"><Skeleton width={i % 2 ? '56%' : '64%'} height={16} /><Skeleton width="30%" height={12} /></div>
        </div>
      ))}</div>
    </div>
    <div className="sks-tab-col sks-tab-new">
      <TabHead w={140} meta={0} />
      <div className="sks-tab-tiles">{times(4).map((i) => <Skeleton key={i} height={73} radius="var(--r-20)" />)}</div>
    </div>
  </div>
);

const Test = () => (
  <div className="sks-tab sks-tab--test">
    <div className="sks-tab-status"><Skeleton width={220} height={14} /><Skeleton width={180} height={14} /></div>
    <div className="sks-tab-col">
      <TabHead w={110} />
      <div className="sks-tab-cards">{times(4).map((i) => <Skeleton key={i} className="sks-tab-card" height="auto" radius="var(--r-24)" />)}</div>
    </div>
  </div>
);

const Records = () => (
  <div className="sks-tab sks-tab--records">
    <div className="sks-tab-filters">{[36, 64, 76, 120].map((w) => <Skeleton key={w} width={w} height={14} />)}</div>
    <div className="sks-tab-col">
      <TabHead w={214} />
      <div>{times(2).map((i) => (
        <div key={i} className="sks-tab-row sks-tab-row--note">
          <Skeleton width={56} height={16} />
          <div className="sks-tab-text"><Skeleton width={120} height={16} /><Skeleton width="min(80%, 320px)" height={12} /></div>
        </div>
      ))}</div>
    </div>
  </div>
);

const LISTS = { sessions: Sessions, tasks: Tasks, ysq: Test, client_notes: Records, concept: ConceptTabSkeleton, plan: PlanSkeleton };

export function ClientTabSkeleton({ tab = 'overview' }: { tab?: ClientTab }) {
  if (tab === 'mode_map') return <div className="tk-canvas sks-map-tab"><ModeMapEditorSkeleton /></div>;
  const List = LISTS[tab as keyof typeof LISTS];
  if (!List) return <OverviewSkeleton />;
  return <div className={tab === 'client_notes' ? 'sks-ov sks-ov--tab sks-ov--records tk-col' : 'sks-ov sks-ov--tab tk-col'}><List /></div>;
}
