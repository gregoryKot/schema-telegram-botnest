import type { ReactNode } from 'react';
import { Skeleton } from '../Skeleton';

const Part = ({ rows = [], tile = true, children }: { rows?: string[]; tile?: boolean; children?: ReactNode }) => (
  <div className={tile ? 'sks-tcp-part ds-card ds-card--tile tcp-part' : 'sks-tcp-part'}>
    <Skeleton width={96} height={14} />
    {rows.map((w, i) => <Skeleton key={i} width={w} height={14} />)}{children}
  </div>
);

/** Силуэт «Концептуализации» по форме «Бланка случая»: тихая строка; запрос крупно, остальное плитками. «⋯» стоит в ряду подвкладок. */
export function ConceptTabSkeleton() {
  return (
    <div className="sks-ov sks-ov--tab tk-col">
      <div className="sks-col">
        <div className="sks-tcp-line"><Skeleton width="34%" height={14} /></div>
        <div className="tcp-blank tcp-blank--case">
          <div className="tcp-blank-col"><Part tile={false}><Skeleton width="72%" height={24} /><Skeleton width="56%" height={24} /></Part><Part rows={['64%']} /><Part rows={['84%', '58%']} /></div>
          <div className="tcp-blank-col"><Part rows={['64%', '58%', '48%']} /><Part rows={['54%']} /></div>
          <div className="tcp-blank-col"><Part rows={['70%']} /><Part rows={['60%', '72%', '50%']} /><Part rows={['48%']} /></div>
        </div>
      </div>
    </div>
  );
}
