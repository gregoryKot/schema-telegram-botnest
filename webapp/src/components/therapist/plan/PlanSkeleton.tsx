import { Skeleton } from '../../Skeleton';

/** Силуэт вкладки: лента фаз, лист с двумя делами, две колонки с заголовками. */
export function PlanSkeleton() {
  return (
    <div className="ps" aria-hidden>
      <div style={{ minHeight: 48 }}><Skeleton width="100%" height={8} radius="var(--r-8)" /></div>
      <Skeleton width="100%" height={262} radius="var(--r-24)" />
      <div className="ps-cols">
        {[0, 1].map((col) => (
          <div key={col} className="ps-col"><Skeleton width="50%" height={26} /><div className="ps-rows">
            {[72, 58, 64].map((w) => <div key={w} className="ps-row"><Skeleton width={`${w}%`} height={18} /></div>)}
          </div></div>
        ))}
      </div>
    </div>
  );
}
