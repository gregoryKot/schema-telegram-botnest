import { Skeleton } from '../../Skeleton';

/** Силуэт плана: подпись рубрики и строки «текст — ярлык статуса» между линиями. */
export function PlanSkeleton() {
  return (
    <div className="pl-group" aria-hidden>
      <Skeleton width={110} height={11} />
      <div className="pl-list">
        {[72, 58, 64].map((w) => <div key={w} className="pl-item"><Skeleton width={`${w}%`} height={16} /><Skeleton width={84} height={24} /></div>)}
      </div>
    </div>
  );
}
