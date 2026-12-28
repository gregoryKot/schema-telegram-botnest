// Силуэт карточки клиента по форме экрана: шапка той же высоты, что tk-head, тело — по форме открытой вкладки.
// Одна форма на загрузку раздела (ClientCardSkeleton оболочки), списка (ClientCardFallback) и данных вкладки
// (TherapistClientSheet). Стили — styles/shell-skeletons.css (главный чанк: CSS вкладок к силуэту ещё не приехал).
import { Skeleton } from '../Skeleton';
import { CardTabSilhouette } from './CardTabSkeletons';
import { ConceptTabSkeleton } from './ConceptTabSkeleton';
import '../../styles/shell-skeletons.css';

/** Шапка: круглая «←», имя со встречей, «+ Заметка» и «⋯», полоса вкладок. */
export function CardHeadSkeleton() {
  return (
    <div className="tk-head-bar"><div className="sks-card-top tk-col">
      <div className="sks-card-head">
        <Skeleton width={44} height={44} radius="50%" />
        <div className="sks-card-name"><Skeleton width={180} height={28} radius="var(--r-8)" /><Skeleton width={120} height={14} /></div>
        <Skeleton className="sks-card-note" width={120} height={44} radius="var(--r-pill)" />
        <Skeleton width={44} height={44} radius="50%" />
      </div>
      <div className="sks-tabs">{[56, 64, 72, 112, 60].map((w, i) => <Skeleton key={i} width={w} height={14} />)}</div>
    </div></div>
  );
}

/** Тело вкладки: «Обзор» — запрос, поле «Сегодня» и плитки; «Концептуализация» — силуэт «Коротко»; остальные — CardTabSkeletons. */
export function OverviewSkeleton({ tab = 'overview' }: { tab?: string }) {
  if (tab === 'concept') return <ConceptTabSkeleton />;
  if (tab !== 'overview') return <CardTabSilhouette tab={tab} />;
  return (
    <div className="sks-ov sks-ov--brief tk-col">
      <div className="sks-brief-who sks-col"><Skeleton width="min(100%, 360px)" height={24} /><Skeleton width="min(80%, 300px)" height={14} /></div>
      <div className="sks-brief-seq">
        <Skeleton className="sks-brief-now" height="auto" radius="var(--r-24)" />
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="sks-brief-card" height="auto" radius="var(--r-24)" />)}
      </div>
    </div>
  );
}
