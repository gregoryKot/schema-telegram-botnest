import { Skeleton } from '../Skeleton';
import { EmptySkeleton, PageHead, PageTabs } from './PageSkeletonParts';
import { shapeRows, wasEmpty } from './shapeMemory';
import '../../styles/shell-skeletons.css';

const WIDTHS = ['62%', '48%', '56%', '52%', '44%', '58%'];

/** Сетка плиток клиентов — знак на круге, имя и строка «когда встреча» (ClientCard); одна на «Клиентов» и «Сегодня».
 *  `alert` — у плиток вторая строка «не заходит N дней». */
export function ClientTilesSkeleton({ rows, alert }: { rows: (number | undefined)[]; alert?: boolean }) {
  return (
    <div className="sks-tt-cq" aria-hidden="true">
      <div className="sks-tt-tiles">{rows.map((h, i) => (
        <div key={i} className={alert ? 'sks-tt-tile sks-tt-tile--client sks-tt-tile--alert' : 'sks-tt-tile sks-tt-tile--client'} style={{ minHeight: h }}>
          <Skeleton width={40} height={40} radius="50%" />
          <div className="sks-col"><Skeleton width="38%" height={16} /><Skeleton width={WIDTHS[i % WIDTHS.length]} height={14} /></div>
        </div>
      ))}</div>
    </div>
  );
}

const FirstClient = () => (
  <div className="sks-add">
    <Skeleton width={110} height={14} />
    <Skeleton height={56} radius="var(--r-16)" />
    <div className="sks-add-opts">{[0, 1].map((i) => <Skeleton key={i} height="auto" radius="var(--r-20)" />)}</div>
    <Skeleton className="sks-add-btn" width="auto" height={44} radius="var(--r-pill)" />
  </div>
);

/** Силуэт «Клиентов»: шапка, плашка сверки кода, если была, поиск, вкладки, легенда и плитки; без клиентов — пустой раздел с формой. */
export function ClientsSkeleton() {
  const none = wasEmpty();
  return (
    <div className="ds-page tc-page sks-page sks-wide" data-testid="clients-skeleton" aria-hidden="true">
      <PageHead kind="clients" w="clamp(139px, 16%, 175px)" sub={!none} />
      {none ? <><EmptySkeleton /><FirstClient /></> : (
        <>
          {shapeRows('claim', 0).map((h, i) => <Skeleton key={i} height={h ?? 155} radius="var(--r-16)" />)}
          <div className="sks-clients">
            <Skeleton height={44} radius="var(--r-16)" />
            <PageTabs first={70} rest={[73, 64, 120]} />
            <div className="sks-legend">{[136, 125, 67, 124].map((w) => <Skeleton key={w} width={w} height={12} />)}</div>
            <ClientTilesSkeleton rows={shapeRows('client', 6)} />
          </div>
        </>
      )}
    </div>
  );
}
