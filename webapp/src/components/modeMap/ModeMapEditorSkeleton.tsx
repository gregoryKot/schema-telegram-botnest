// Силуэт редактора карт на компьютере: ряд карт, палитра слева и холст (ModeMapSkeleton); на телефоне — листы.
import { Skeleton } from '../Skeleton';
import { ModeMapSkeleton } from './ModeMapSkeleton';
import '../../styles/client-tab-skeleton.css';

export function ModeMapEditorSkeleton() {
  return (
    <div className="sks-map" aria-hidden>
      <div className="sks-map-sheets">
        <Skeleton className="sks-map-h" width={96} height={20} />
        {[240, 224, 160].map((w) => <Skeleton key={w} width={w} height={44} radius="var(--r-pill)" />)}
      </div>
      <div className="sks-map-work">
        <div className="sks-map-pal">
          <Skeleton width="100%" height={40} radius="var(--r-pill)" />
          {['40%', '72%', '80%', '64%', '32%', '56%', '40%'].map((w, i) => <Skeleton key={i} width={w} height={14} />)}
        </div>
        <div className="sks-map-canvas"><ModeMapSkeleton /></div>
      </div>
    </div>
  );
}
