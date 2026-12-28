// Силуэт холста карты режимов на время загрузки (ModeMapSelector): плашка
// тулбара в левом верхнем углу, где в ModeMapCanvas стоит Panel top-left, и
// три плашки-узла вразброс — правило «загрузка — скелетон по форме контента»,
// а не текст «Загрузка…» (.claude/rules/frontend.md). Плашки — общий Skeleton
// (.skel), раскладка — .mm2-skel* в styles/sheet-modemap.css.
import { Skeleton } from '../Skeleton';

/** Узлы-силуэты: положение в процентах холста и ширина плашки. */
const NODES: { left: string; top: string; width: number }[] = [
  { left: '10%', top: '28%', width: 150 },
  { left: '48%', top: '44%', width: 170 },
  { left: '20%', top: '66%', width: 150 },
];

/** `chrome` — редактор на компьютере: над холстом ряд карт, слева палитра (просмотр одной карты — только холст). */
export function ModeMapSkeleton({ chrome }: { chrome?: boolean }) {
  const canvas = (
    <div className="mm2-skel" data-testid="mm-skeleton" aria-hidden>
      <div className="mm2-skel-bar">
        {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} width={36} height={36} radius={10} />)}
      </div>
      {NODES.map((n) => (
        <Skeleton key={n.left + n.top} width={n.width} height={56} radius={14} style={{ position: 'absolute', left: n.left, top: n.top }} />
      ))}
    </div>
  );
  if (!chrome) return canvas;
  return (
    <div className="mm2-skel-chrome">
      <div className="mm2-skel-maps" aria-hidden>{[220, 170, 140].map((w) => <Skeleton key={w} width={w} height={44} radius="var(--r-16)" />)}</div>
      <div className="mm2-skel-row">
        <div className="mm2-skel-pal" aria-hidden>{[90, 70, 80, 60, 75].map((w, i) => <Skeleton key={i} width={`${w}%`} height={16} />)}</div>
        {canvas}
      </div>
    </div>
  );
}
