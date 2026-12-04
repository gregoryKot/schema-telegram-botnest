import { PAPER_HUE } from '../../../../shared/src/theme/entityLook';
import { hueStyle } from '../../lib/tone';
import { Skeleton } from '../Skeleton';

/** Бумага плашек цикла в силуэте: тихий триггер и три оттенка групп — та же форма, что у «Коротко», только тише. */
const CYCLE: (number | null)[] = [null, PAPER_HUE.rose, PAPER_HUE.clay, PAPER_HUE.sky];

/** Силуэт «Концептуализации» по форме «Коротко»: тихая строка с «Схемой», вкладки, запрос и цель, четыре плашки цикла,
 *  потребности между линиями, две свёрнутые строки «Схемы» и «Режимы». */
export function ConceptTabSkeleton() {
  return (
    <div className="sks-ov sks-ov--tab sks-ov--concept">
      <div className="sks-col">
        <div className="sks-tcp-line"><Skeleton width="34%" height={12} /><Skeleton width={104} height={44} radius={12} /></div>
        <div className="sks-tabs">{[64, 72, 80, 112].map((w) => <Skeleton key={w} width={w} height={14} />)}</div>
        <div className="sks-tcp-lead"><Skeleton width={64} height={11} /><Skeleton width="56%" height={26} radius={8} /><Skeleton width={180} height={12} /></div>
        <div className="sks-tcp-cycle">
          {CYCLE.map((h, i) => (
            <div key={i} className={h === null ? 'sks-tcp-card sks-tcp-card--plain' : 'pp-paper sks-paper sks-tcp-card'} style={hueStyle(h ?? undefined)}>
              <Skeleton width={64} height={10} /><Skeleton width="80%" height={16} /><Skeleton width="60%" height={11} />
            </div>
          ))}
        </div>
        <div className="sks-tcp-needs"><Skeleton width="36%" height={14} /><Skeleton width="28%" height={14} /></div>
        {[0, 1].map((i) => <div key={i} className="sks-tcp-fold"><Skeleton width={84} height={18} /><Skeleton width={120} height={14} /></div>)}
      </div>
    </div>
  );
}
