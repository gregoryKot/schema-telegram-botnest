import { Skeleton } from '../../Skeleton';
import { TextLine } from '../TabSkeletonParts';
import { times } from '../shapeMemory';

/** Силуэт «Плана»: лента фаз, лист сессии, «Ещё в этой фазе» и шаг к следующей, внизу цель и подсказки. */
export function PlanSkeleton() {
  return (
    <div className="sks-plan" aria-hidden>
      <div className="sks-plan-strip">{times(3).map((i) => <div key={i}><Skeleton height={8} /><Skeleton className="sks-plan-name" width="56%" height={14} /></div>)}</div>
      <div className="sks-plan-where"><Skeleton width={180} height={14} /></div>
      <Skeleton className="sks-plan-sheet" height="auto" radius="var(--r-24)" />
      <div className="sks-plan-cols">
        <div><TextLine w={160} h={26} /><TextLine w="min(80%, 280px)" h={28} /><TextLine w="56%" h={52} /></div>
        <div className="sks-plan-step"><TextLine w="min(80%, 280px)" h={44} /></div>
      </div>
      <div className="sks-plan-foot"><TextLine w="min(90%, 400px)" h={48} /><TextLine w={96} h={44} /></div>
    </div>
  );
}
