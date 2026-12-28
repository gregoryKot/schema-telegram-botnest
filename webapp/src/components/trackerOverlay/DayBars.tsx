import type { CSSProperties } from 'react';
import type { Need } from '../../types';
import { useNeedData } from '../../needData';
import { wordForValue } from '../../../../shared/src/needs/ratingWords';
import { needDataColor } from '../needDataColor';
import { ratingShare } from '../../../../shared/src/needs/ratingShare';

/**
 * Пять горизонтальных полос дня (экран «Готово»): цветом своей потребности — только те, о которых
 * говорит заголовок (`focus`), остальные тихие. Без оценки — пустой паз. Длину задаёт `--v`.
 */
export function DayBars({ needs, ratings, focus }: { needs: Need[]; ratings: Record<string, number>; focus: string[] }) {
  const NEED_DATA = useNeedData();
  return (
    <ul className="tq-bars" aria-label="Оценки по потребностям">
      {needs.map((n) => {
        const v = ratings[n.id] ?? 0;
        const color = focus.includes(n.id) ? needDataColor(n.id) : undefined;
        const style = { '--v': ratingShare(v), ...(color && { '--bar': color }) } as CSSProperties;
        const name = NEED_DATA[n.id]?.name ?? n.chartLabel;
        return (
          <li key={n.id} aria-label={`${name}: ${wordForValue(v)?.label ?? 'нет оценки'}`}>
            <span className="tq-bar-cap" aria-hidden="true">{name}</span>
            <span className="tq-bar-slot" aria-hidden="true">
              <span className={'tq-bar-col' + (v > 0 ? ' is-rated' : '')} style={style} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}
