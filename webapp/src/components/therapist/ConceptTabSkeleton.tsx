import { Skeleton } from '../Skeleton';

/** Раздел «Бланка случая»: плитка, подпись и строки. */
const Part = ({ part, rows }: { part: string; rows: string[] }) => (
  <div className={`ds-card ds-card--tile sks-tcp-part sks-tcp-part--${part}`}>
    <Skeleton width={72} height={14} />
    {rows.map((w, i) => <Skeleton key={i} width={w} height={14} />)}
  </div>
);

/** Силуэт «Концептуализации»: строка статуса, «+ Цикл режимов», запрос крупно плитки разделов в две колонки, «Заметки» и «Полная». */
export function ConceptTabSkeleton() {
  return (
    <div className="sks-tcp">
      <div className="sks-tcp-line"><Skeleton width={280} height={14} /></div>
      <Skeleton width={170} height={44} radius="var(--r-pill)" />
      <div className="sks-tcp-blank">
        <div className="sks-tcp-col">
          <div className="sks-tcp-lead"><Skeleton width={56} height={14} /><Skeleton width="72%" height={24} /><Skeleton width={160} height={14} /></div>
          <Part part="goal" rows={['84%']} />
          <Part part="text" rows={['64%']} />
          <Part part="schemas" rows={['64%', '40%', '58%', '36%']} />
        </div>
        <div className="sks-tcp-col">
          <Part part="text" rows={['70%']} />
          <Part part="modes" rows={['32%', '60%', '28%', '56%', '32%', '64%']} />
        </div>
      </div>
      <div className="sks-tcp-notes"><Skeleton width={64} height={14} /></div>
      <Skeleton className="sks-tcp-full" height="auto" radius="var(--r-24)" />
    </div>
  );
}
