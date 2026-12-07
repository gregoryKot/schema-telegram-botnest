import { Skeleton } from '../../Skeleton';
import { BlankRows } from '../blank/BlankRow';

/** Силуэт плана: строки «текст — ярлык статуса» между линиями, как строки «бланка». */
export function PlanSkeleton() {
  return (
    <BlankRows>
      {[72, 58, 64].map((w) => <div key={w} className="tcp-row tcp-row--nolead" aria-hidden><Skeleton width={`${w}%`} height={18} /><Skeleton width={84} height={20} /></div>)}
    </BlankRows>
  );
}
