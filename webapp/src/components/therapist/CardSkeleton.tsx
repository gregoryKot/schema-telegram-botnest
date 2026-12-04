// Силуэт карточки клиента по форме экрана (r1, L5): шапка той же высоты, что tk-head (телефон 219, компьютер 232),
// и тело вкладки по сетке «Обзора» (tk-ov: колонки 7fr/5fr с 1024). Одна форма на
// загрузку раздела (ClientCardSkeleton оболочки), на загрузку списка (ClientCardFallback) и на загрузку данных
// вкладки (TherapistClientSheet, бывший .tk-load с контурными прямоугольниками) — силуэт не меняется третьей формой.
// Стили — styles/shell-skeletons.css (главный чанк: CSS карточки к силуэту ещё не приехал).
import type { ReactNode } from 'react';
import { hueStyle } from '../../lib/tone';
import { Skeleton } from '../Skeleton';
import { ConceptTabSkeleton } from './ConceptTabSkeleton';
import '../../styles/shell-skeletons.css';

const Sheet = ({ h, cls, children }: { h: number; cls: string; children: ReactNode }) => (
  <div className={`pp-paper sks-paper sks-sheet ${cls}`} style={hueStyle(h)}><Skeleton width={110} height={11} />{children}</div>
);

/** Шапка: «← Все клиенты» и «⋯», круг и имя с метой, полоса вкладок. */
export function CardHeadSkeleton() {
  return (
    <div className="sks-card-top">
      <div className="sks-card-back"><Skeleton width={110} height={13} /><Skeleton width={44} height={44} radius="50%" /></div>
      <div className="sks-card-head">
        <Skeleton width={56} height={56} radius="50%" />
        <div className="sks-col"><Skeleton width="44%" height={28} radius={8} /><Skeleton width="62%" height={12} /><Skeleton width="38%" height={12} /></div>
      </div>
      <div className="sks-tabs">{[64, 120, 112, 64, 72, 56].map((w, i) => <Skeleton key={i} width={w} height={14} />)}</div>
    </div>
  );
}

/** Тело «Обзора»: слева лист «Прошлая сессия» и строки заданий, справа цель и три свёртки.
 *  «Концептуализация» — силуэт «Коротко», другие вкладки — белые листы без обводки. */
export function OverviewSkeleton({ tab = 'overview' }: { tab?: string }) {
  if (tab === 'concept') return <ConceptTabSkeleton />;
  if (tab !== 'overview') return <div className="sks-ov sks-ov--tab"><div className="sks-col">{[96, 160].map((h) => <div key={h} className="sks-leaf" style={{ height: h }} />)}</div></div>;
  return (
    <div className="sks-ov">
      <div className="sks-col">
        <Sheet h={70} cls="sks-ov-note"><Skeleton width="50%" height={22} /><Skeleton width="92%" height={14} /><Skeleton width="84%" height={14} /><Skeleton width="60%" height={14} /></Sheet>
        <Skeleton width={120} height={12} />
        <div className="sks-rows">{[0, 1, 2].map((i) => <div key={i} className="sks-row sks-row--tight"><Skeleton width={`${70 - i * 12}%`} height={14} /></div>)}</div>
      </div>
      <div className="sks-col">
        <Skeleton width={120} height={12} /><Skeleton width="86%" height={18} />
        {[96, 104, 168].map((w) => <div key={w} className="sks-tcp-fold"><Skeleton width={w} height={18} /></div>)}
      </div>
    </div>
  );
}
