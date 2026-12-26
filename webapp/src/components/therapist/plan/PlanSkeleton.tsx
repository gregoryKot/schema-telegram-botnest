import { Skeleton } from '../../Skeleton';

/** Силуэт вкладки: лента фаз, лист сессии, две колонки. */
export function PlanSkeleton() {
  return (
    <div className="ps" aria-hidden>
      <Skeleton width="100%" height={8} radius={8} />
      <Skeleton width="100%" height={190} radius={16} />
      <div className="ps-cols">
        {[0, 1].map((col) => (
          <div key={col} className="ps-rows">
            {[72, 58, 64].map((w) => <div key={w} className="ps-row"><Skeleton width={`${w}%`} height={18} /></div>)}
          </div>
        ))}
      </div>
    </div>
  );
}
