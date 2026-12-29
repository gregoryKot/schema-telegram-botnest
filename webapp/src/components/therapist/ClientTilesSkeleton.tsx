import { Skeleton } from '../Skeleton';
import '../../styles/shell-skeletons.css';

/** Плитка клиента: знак на круге, имя и строка «когда встреча» — как ClientCard. */
const ClientTile = ({ w }: { w: string }) => (
  <div className="sks-tt-tile sks-tt-tile--client">
    <Skeleton width={40} height={40} radius="50%" />
    <div className="sks-col"><Skeleton width="38%" height={16} /><Skeleton width={w} height={14} /></div>
  </div>
);

/** Сетка плиток клиентов по форме списка; одна на «Клиентов», «Сегодня» и силуэт оболочки. */
export function ClientTilesSkeleton({ widths = ['62%', '48%', '56%', '52%', '44%', '58%'] }: { widths?: string[] }) {
  return (
    <div className="sks-tt-cq" aria-hidden="true">
      <div className="sks-tt-tiles">{widths.map((w, i) => <ClientTile key={i} w={w} />)}</div>
    </div>
  );
}

/** Силуэт «Клиентов» в оболочке: шапка, поле поиска и плитки. */
export function ClientsSkeleton() {
  return (
    <div className="ds-page tc-page sks-page sks-wide" data-testid="clients-skeleton">
      <div className="sks-head"><Skeleton width={150} height={12} /><Skeleton width="40%" height={36} radius="var(--r-8)" /></div>
      <Skeleton height={44} radius="var(--r-16)" />
      <ClientTilesSkeleton />
    </div>
  );
}
