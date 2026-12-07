import type { ReactNode } from 'react';
import { PAPER_HUE } from '../../../../shared/src/theme/entityLook';
import { hueStyle } from '../../lib/tone';
import { Skeleton } from '../Skeleton';

const Part = ({ rows = [], children }: { rows?: string[]; children?: ReactNode }) => (
  <div className="sks-tcp-part">
    <div className="tcp-blank-h"><Skeleton width={38} height={24} radius={8} /><Skeleton width={132} height={22} /></div>
    {rows.map((w, i) => <Skeleton key={i} width={w} height={14} />)}{children}
  </div>
);
const SHEETS = [PAPER_HUE.rose, PAPER_HUE.clay, PAPER_HUE.sky].map((h) => (
  <div key={h} className="pp-paper sks-paper sks-tcp-card" style={hueStyle(h)}><Skeleton width={120} height={10} /><Skeleton width="60%" height={16} /></div>
));

/** Силуэт «Концептуализации» по форме «Бланка случая»: тихая строка, слева четыре раздела, справа триггеры, листы режимов, цель. */
export function ConceptTabSkeleton() {
  return (
    <div className="sks-ov sks-ov--tab sks-ov--concept">
      <div className="sks-col">
        <div className="sks-tcp-line"><Skeleton width="34%" height={12} /><Skeleton width={44} height={44} radius={12} /></div>
        <div className="tcp-blank">
          <div className="tcp-blank-col"><Part rows={['72%', '56%']} /><Part rows={['84%']} /><Part rows={['36%', '32%']} /><Part rows={['64%', '58%', '48%']} /></div>
          <div className="tcp-blank-col"><Part rows={['70%']} /><Part>{SHEETS}</Part><Part rows={['48%']} /></div>
        </div>
      </div>
    </div>
  );
}
