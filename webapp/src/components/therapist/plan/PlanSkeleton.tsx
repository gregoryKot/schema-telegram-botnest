import { Skeleton } from '../../Skeleton';

/** Силуэт плана: подпись рубрики и лист со строками «статус — текст». */
export function PlanSkeleton() {
  return (
    <div className="pl-group" aria-hidden>
      <Skeleton width={110} height={11} />
      <div className="pp-leaf pl-list">
        {[72, 58, 64].map((w) => <div key={w} className="pl-item"><Skeleton width={96} height={36} /><Skeleton width={`${w}%`} height={16} /></div>)}
      </div>
    </div>
  );
}
