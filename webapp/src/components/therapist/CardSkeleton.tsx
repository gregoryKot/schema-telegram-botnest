// Силуэт карточки клиента по форме экрана (r1, L5): шапка той же высоты, что tk-head (телефон 176, компьютер 118),
// и тело вкладки по форме «Обзора». Одна форма на загрузку раздела (ClientCardSkeleton оболочки), списка
// (ClientCardFallback) и данных вкладки (ClientTabSkeleton) — силуэт не меняется третьей формой.
// Стили — styles/shell-skeletons.css (главный чанк: CSS карточки к силуэту ещё не приехал).
import { Skeleton } from '../Skeleton';
import type { ClientTab } from './clientSheetTypes';
import { shapeRows } from './shapeMemory';
import { topTabOf } from './clientTabRoute';
import '../../styles/shell-skeletons.css';
import '../../styles/overview-grid.css';

/** Шапка: круглая «←», имя со встречей, «+ Заметка» и «⋯», полоса вкладок; `tab` внутри «Схем и плана» — и второй ряд. */
export function CardHeadSkeleton({ tab = 'overview' }: { tab?: ClientTab }) {
  return (
    <div className="tk-head-bar"><div className="sks-card-top tk-col">
      <div className="sks-card-head">
        <Skeleton width={44} height={44} radius="50%" />
        <div className="sks-card-name"><Skeleton width={180} height={28} radius="var(--r-8)" /><Skeleton width={120} height={14} /></div>
        <Skeleton className="sks-card-note" width={120} height={44} radius="var(--r-pill)" />
        <Skeleton width={44} height={44} radius="50%" />
      </div>
      <div className="sks-tabs">{[56, 64, 72, 112, 60].map((w, i) => <Skeleton key={i} width={w} height={14} />)}</div>
      {topTabOf(tab) === 'case' && <div className="sks-tabs sks-tabs--sub">{[130, 34, 42, 30].map((w) => <Skeleton key={w} width={w} height={14} />)}</div>}
    </div></div>
  );
}

/** Тело «Обзора» в сетке самого экрана (overview-grid.css): запрос с «О клиенте» и плитки прошлого раза, впервые — первый ряд. */
export function OverviewSkeleton() {
  const [who] = shapeRows('who', 0);
  const tiles = shapeRows('tile', 0);
  return (
    <div className="sks-ov sks-ov--brief tk-col">
      <div className="ov-who" style={{ minHeight: who }}><Skeleton width="min(100%, 360px)" height={24} /><Skeleton width="min(80%, 320px)" height={16} /></div>
      <ul className={tiles.length > 0 ? 'ov-seq' : 'ov-seq ov-seq--skel'}>
        {(tiles.length > 0 ? tiles : [undefined, undefined, undefined]).map((h, i) => (
          <li key={i} className="ds-card ds-card--tile sks-ov-tile" style={{ minHeight: h }}><Skeleton width={80} height={14} /><Skeleton width="88%" height={16} /><Skeleton width="56%" height={16} /></li>
        ))}
      </ul>
    </div>
  );
}
