// Силуэт вкладки карточки клиента по форме готового экрана: пока грузятся данные карточки или список.
import { Skeleton } from '../Skeleton';
import { OverviewSkeleton } from './CardSkeleton';
import { ConceptTabSkeleton } from './ConceptTabSkeleton';
import { PlanSkeleton } from './plan/PlanSkeleton';
import { ModeMapEditorSkeleton } from '../modeMap/ModeMapEditorSkeleton';
import '../../styles/client-tab-skeleton.css';

const times = (n: number) => Array.from({ length: n }, (_, i) => i);
const Head = ({ w }: { w: number }) => <div className="sks-tab-head"><Skeleton width={w} height={20} /><Skeleton width={24} height={14} /></div>;

const Sessions = () => (
  <div className="sks-tab sks-tab--sessions">
    <div className="sks-tab-col">
      <Head w={200} />
      <Skeleton width="100%" height={188} radius="var(--r-16)" />
      <Skeleton width="100%" height={48} radius="var(--r-16)" />
      <div className="sks-tab-foot"><Skeleton width={104} height={14} /><Skeleton width={180} height={52} radius="var(--r-pill)" /></div>
    </div>
    <div className="sks-tab-col">
      <Head w={180} />
      {times(2).map((i) => <div key={i} className="sks-tab-row"><Skeleton width={56} height={16} /><Skeleton width={i ? '36%' : '64%'} height={16} /></div>)}
    </div>
  </div>
);

const Tasks = () => (
  <div className="sks-tab sks-tab--tasks">
    <div className="sks-tab-col">
      <Head w={120} />
      {times(3).map((i) => (
        <div key={i} className="sks-tab-row">
          <Skeleton width={44} height={44} radius="var(--r-16)" />
          <div className="sks-col"><Skeleton width={i === 1 ? '56%' : '72%'} height={16} /><Skeleton width="30%" height={12} /></div>
        </div>
      ))}
    </div>
    <div className="sks-tab-col">
      <Head w={140} />
      <div className="sks-tab-tiles">{times(4).map((i) => <Skeleton key={i} height={68} radius="var(--r-16)" />)}</div>
    </div>
  </div>
);

const Test = () => (
  <div className="sks-tab sks-tab--test">
    <div className="sks-tab-head"><Skeleton width="min(60%, 280px)" height={14} /><Skeleton width={104} height={14} /></div>
    <Head w={140} />
    <div className="sks-tab-cards">{times(4).map((i) => <Skeleton key={i} className="sks-tab-card" height="auto" radius="var(--r-24)" />)}</div>
  </div>
);

const Records = () => (
  <div className="sks-tab sks-tab--records">
    <div className="sks-tab-filters">{[48, 72, 80, 128].map((w) => <Skeleton key={w} width={w} height={14} />)}</div>
    <Head w={220} />
    {times(3).map((i) => (
      <div key={i} className="sks-tab-row">
        <Skeleton width={48} height={16} />
        <div className="sks-col"><Skeleton width={i === 1 ? '48%' : '32%'} height={16} /><Skeleton width="56%" height={12} /></div>
      </div>
    ))}
  </div>
);

const LISTS = { sessions: Sessions, tasks: Tasks, ysq: Test, client_notes: Records };

export function ClientTabSkeleton({ tab = 'overview' }: { tab?: string }) {
  if (tab === 'concept') return <ConceptTabSkeleton />;
  if (tab === 'mode_map') return <div className="tk-canvas sks-map-tab"><ModeMapEditorSkeleton /></div>;
  if (tab === 'plan') return <div className="sks-ov sks-ov--tab tk-col"><PlanSkeleton /></div>;
  const List = LISTS[tab as keyof typeof LISTS];
  if (!List) return <OverviewSkeleton />;
  return <div className={tab === 'client_notes' ? 'sks-ov sks-ov--tab sks-ov--records tk-col' : 'sks-ov sks-ov--tab tk-col'}><List /></div>;
}
