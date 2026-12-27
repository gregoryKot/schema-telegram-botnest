// Силуэт карточки клиента по форме экрана (r1, L5): шапка той же высоты, что tk-head (телефон 176, компьютер 118),
// и тело вкладки по форме «Обзора». Одна форма на загрузку раздела (ClientCardSkeleton оболочки), списка
// (ClientCardFallback) и данных вкладки (TherapistClientSheet) — силуэт не меняется третьей формой.
// Стили — styles/shell-skeletons.css (главный чанк: CSS карточки к силуэту ещё не приехал).
import type { ReactNode } from 'react';
import { hueStyle } from '../../lib/tone';
import { Skeleton } from '../Skeleton';
import { ConceptTabSkeleton } from './ConceptTabSkeleton';
import '../../styles/shell-skeletons.css';
const Sheet = ({ h, cls, children }: { h: number; cls: string; children: ReactNode }) => (
  <div className={`pp-paper sks-paper sks-sheet ${cls}`} style={hueStyle(h)}><Skeleton width={110} height={11} />{children}</div>
);

/** Шапка: круглая «←», имя со встречей, «+ Заметка» и «⋯», полоса вкладок. */
export function CardHeadSkeleton() {
  return (
    <div className="sks-card-top">
      <div className="sks-card-head">
        <Skeleton width={44} height={44} radius="50%" />
        <div className="sks-card-name"><Skeleton width={180} height={28} radius={8} /><Skeleton width={120} height={14} /></div>
        <Skeleton className="sks-card-note" width={120} height={44} radius="var(--r-pill)" />
        <Skeleton width={44} height={44} radius="50%" />
      </div>
      <div className="sks-tabs">{[56, 64, 72, 112, 60].map((w, i) => <Skeleton key={i} width={w} height={14} />)}</div>
    </div>
  );
}

/** Тело «Обзора»: запрос и три кружка режимов, дорожка из трёх узлов (сегодняшний — лист) и кнопки разделов.
 *  «Концептуализация» — силуэт «Коротко», другие вкладки — белые листы со строками. */
export function OverviewSkeleton({ tab = 'overview' }: { tab?: string }) {
  if (tab === 'concept') return <ConceptTabSkeleton />;
  if (tab !== 'overview') return <div className="sks-ov sks-ov--tab"><div className="sks-col">{[96, 160].map((h) => <div key={h} className="sks-leaf" style={{ height: h }}><Skeleton width="45%" height={18} /><Skeleton width="80%" /></div>)}</div></div>;
  return (
    <div className="sks-ov sks-ov--brief">
      <div className="sks-brief-who">
        <div className="sks-col"><Skeleton width="min(100%, 420px)" height={24} radius={8} /><Skeleton width="min(80%, 320px)" height={14} /></div>
        <div className="sks-brief-modes">{[0, 1, 2].map((i) => <Skeleton key={i} width={76} height={76} radius="50%" />)}</div>
      </div>
      <div className="sks-brief-seq">
        <div className="sks-col"><Skeleton width={110} height={12} /><Skeleton width="92%" height={16} /><Skeleton width="60%" height={16} /></div>
        <div className="sks-col"><Skeleton width={90} height={12} /><Skeleton width="70%" height={16} /><Skeleton width="84%" height={14} /></div>
        <Sheet h={58} cls="sks-brief-now"><Skeleton width="80%" height={24} /><Skeleton width="55%" height={24} /></Sheet>
      </div>
      <div className="sks-brief-more">{[112, 86, 82, 98].map((w) => <Skeleton key={w} width={w} height={44} radius={16} />)}</div>
    </div>
  );
}
