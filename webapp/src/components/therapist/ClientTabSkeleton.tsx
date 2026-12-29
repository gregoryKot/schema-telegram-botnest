// Силуэт вкладки карточки клиента на местах готового экрана: один на оболочку, список и данные карточки.
// Стили — client-tab-skeleton.css (грузится с оболочкой). Сверка с экраном — e2e-browser/skeleton-match.spec.ts.
import { Skeleton } from '../Skeleton';
import type { ClientTab } from './clientSheetTypes';
import { OverviewSkeleton } from './CardSkeleton';
import { ConceptTabSkeleton } from './ConceptTabSkeleton';
import { PlanSkeleton } from './plan/PlanSkeleton';
import { ModeMapEditorSkeleton } from '../modeMap/ModeMapEditorSkeleton';
import { EmptySkeleton } from './PageSkeletonParts';
import { shapeRows, times, wasEmpty } from './shapeMemory';
import { TabHead, TextLine } from './TabSkeletonParts';

const Sessions = () => {
  const done = shapeRows('done', 1);
  const past = shapeRows('past', 3);
  return (
  <div className="sks-tab sks-tab--sessions">
    <div className="sks-tab-col">
      <TabHead w={146} meta={120} />
      <div className="sks-note">
        <Skeleton className="sks-note-field" height="auto" radius="var(--r-16)" />
        <div className="sks-note-done">
          {done.length > 0 && <TextLine w={88} h={20} />}
          {done.map((h, i) => <Skeleton key={i} height={h ?? 50} radius="var(--r-16)" />)}
          <TextLine w={160} h={46} />
        </div>
        {done.length > 0 && <TextLine w="min(80%, 320px)" h={20} />}
        <div className="sks-tab-foot"><TextLine w={110} h={46} /><Skeleton className="sks-note-save" width="auto" height={52} radius="var(--r-pill)" /></div>
      </div>
    </div>
    <div className="sks-tab-col">
      <TabHead w={171} />
      <div>{past.map((h, i) => <div key={i} className="sks-tab-row sks-tab-row--past" style={{ minHeight: h }}><Skeleton width={56} height={16} /><Skeleton width={i ? '36%' : '64%'} height={16} /></div>)}{past.length === 0 && <TextLine w={188} h={40} />}</div>
    </div>
  </div>
  );
};

const Tasks = () => (
  <div className="sks-tab sks-tab--tasks">
    <div className="sks-tab-col">
      <TabHead w={85} />
      <div>{shapeRows('task', 5).map((h, i) => (
        <div key={i} className="sks-tab-row sks-tab-row--task" style={{ minHeight: h }}>
          <Skeleton width={44} height={44} radius="var(--r-16)" />
          <div className="sks-tab-text"><Skeleton width={i % 2 ? '56%' : '64%'} height={16} /><Skeleton width="30%" height={12} /></div>
        </div>
      ))}</div>
    </div>
    <div className="sks-tab-col sks-tab-new">
      <TabHead w={140} meta={0} />
      <div className="sks-tab-tiles">{times(4).map((i) => <Skeleton key={i} height="auto" radius="var(--r-20)" />)}</div>
    </div>
  </div>
);

const Test = () => (
  <div className="sks-tab sks-tab--test">
    <div className="sks-tab-status"><Skeleton width={220} height={14} /><Skeleton width={180} height={14} /></div>
    <div className="sks-tab-col">
      <TabHead w={110} />
      <div className="sks-tab-cards">{shapeRows('card', 4).map((h, i) => <Skeleton key={i} className="sks-tab-card" height="auto" radius="var(--r-24)" style={{ minHeight: h }} />)}</div>
    </div>
  </div>
);

const Records = () => (
  <div className="sks-tab sks-tab--records">
    <div className="sks-tab-filters">{[40, 68, 80, 124].map((w) => <Skeleton key={w} width={w} height={14} />)}</div>
    <div className="sks-tab-col">
      <TabHead w={214} />
      <div>{shapeRows('note', 2).map((h, i) => (
        <div key={i} className="sks-tab-row sks-tab-row--note" style={{ minHeight: h }}>
          <Skeleton width={64} height={16} />
          <div className="sks-tab-text"><Skeleton width={120} height={16} /><Skeleton width="min(80%, 320px)" height={12} /></div>
        </div>
      ))}</div>
    </div>
  </div>
);

const LISTS = { sessions: Sessions, tasks: Tasks, ysq: Test, client_notes: Records, concept: ConceptTabSkeleton, plan: PlanSkeleton };

/** Кнопка пустой вкладки — шириной настоящей. */
const EMPTY_BTN: Partial<Record<ClientTab, number>> = { tasks: 166, client_notes: 147, plan: 145, ysq: 161, concept: 166 };

export function ClientTabSkeleton({ tab = 'overview' }: { tab?: ClientTab }) {
  if (tab !== 'mode_map' && wasEmpty()) {
    return (
      <div className="sks-ov sks-ov--tab sks-ov--empty tk-col">
        <EmptySkeleton btn={EMPTY_BTN[tab] ?? 172}>
          {tab === 'tasks' && <div className="sks-empty-chips">{[152, 156, 198, 166].map((w) => <Skeleton key={w} width="auto" height={44} radius="var(--r-pill)" style={{ flex: `0 0 ${w}px` }} />)}</div>}
        </EmptySkeleton>
        {tab === 'concept' && <Skeleton className="sks-tcp-full" height="auto" radius="var(--r-24)" />}
      </div>
    );
  }
  if (tab === 'mode_map') return <div className="tk-canvas sks-map-tab"><ModeMapEditorSkeleton /></div>;
  const List = LISTS[tab as keyof typeof LISTS];
  if (!List) return <OverviewSkeleton />;
  return <div className={tab === 'client_notes' ? 'sks-ov sks-ov--tab sks-ov--records tk-col' : 'sks-ov sks-ov--tab tk-col'}><List /></div>;
}
