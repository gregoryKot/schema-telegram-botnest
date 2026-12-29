// Силуэт «Карт»: на компьютере — полоса карт, палитра и холст с панелями; на телефоне — подсказка и листы карт.
// Один на вкладку карточки, список карт и открытие карты (ModeMapSelector): вид меняется один раз.
import { Skeleton } from '../Skeleton';
import { EmptySkeleton } from '../therapist/PageSkeletonParts';
import { times, wasEmpty } from '../therapist/shapeMemory';
import { TabHead, TextLine } from '../therapist/TabSkeletonParts';

const Buttons = ({ n }: { n: number }) => times(n).map((i) => <Skeleton key={i} width={40} height={40} radius="var(--r-pill)" />);

/** `top` — полоса карт: при смене карты на экране уже стоит настоящая. */
export function ModeMapEditorSkeleton({ top = true }: { top?: boolean }) {
  if (top && wasEmpty()) {
    return (
      <div className="sks-map-none tk-col" data-testid="mm-skeleton" aria-hidden>
        <EmptySkeleton btn={262} className="sks-empty--maps">
          <div className="sks-map-kinds">{times(5).map((i) => <Skeleton key={i} height={72} radius="var(--r-20)" />)}</div>
        </EmptySkeleton>
      </div>
    );
  }
  return (
    <div className="sks-map" data-testid="mm-skeleton" aria-hidden>
      {top && (
        <div className="sks-map-top">
          <Skeleton width={278} height={44} radius="var(--r-pill)" />
          <Skeleton width={139} height={44} radius="var(--r-pill)" />
          <Skeleton width={40} height={40} radius="var(--r-pill)" />
        </div>
      )}
      <div className="sks-map-work">
        <div className="sks-map-pal">
          <div className="sks-map-find"><Skeleton width={179} height={44} radius="var(--r-16)" /><Skeleton width={40} height={40} radius="var(--r-pill)" /></div>
          <div className="sks-map-row"><Skeleton width={72} height={16} /></div>
          {[128, 112, 144].map((w) => <div key={w} className="sks-map-row sks-map-row--mode"><Skeleton width={w} height={14} /></div>)}
          {[60, 68, 148].map((w) => <div key={w} className="sks-map-row"><Skeleton width={w} height={16} /></div>)}
        </div>
        <div className="sks-map-canvas">
          <div className="sks-map-status"><Skeleton width={140} height={14} /></div>
          <div className="sks-map-bar"><Buttons n={9} /></div>
          <div className="sks-map-bar sks-map-bar--zoom"><Buttons n={4} /></div>
        </div>
      </div>
      <div className="sks-map-phone">
        <div className="sks-map-note"><TextLine w="92%" h={20} /><TextLine w="56%" h={20} /></div>
        <TabHead w={64} />
        <Skeleton height={130} radius="var(--r-20)" />
      </div>
    </div>
  );
}
