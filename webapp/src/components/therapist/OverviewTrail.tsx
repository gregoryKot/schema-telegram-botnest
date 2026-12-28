import type { ReactNode } from 'react';
import type { ClientTab } from './clientSheetTypes';
import { SPARK, type Since } from './overviewRecallModel';

function Spark({ points }: { points: Since['points'] }) {
  const [x, y] = points[points.length - 1];
  return (
    <svg className="ov-spark" viewBox={`0 0 ${SPARK.width} ${SPARK.height}`} aria-hidden="true">
      <polyline points={points.map((p) => p.join(',')).join(' ')} />
      <circle cx={x} cy={y} r="4" />
    </svg>
  );
}

interface Props {
  /** Последняя фраза прошлой сессии; нет — ''. */
  past: string;
  since: Since | null;
  onTab: (tab: ClientTab) => void;
  /** Остальные плитки («Задание», «Режимы»): пустые сами не рисуются. */
  children?: ReactNode;
}

/** Плитки «В прошлый раз», «С тех пор» и соседи; плитка без данных не рисуется. */
export function OverviewTrail({ past, since, onTab, children }: Props) {
  return (
    <ul className="ov-seq">
      {past && (
        <li className="ds-card ds-card--tile">
          <h2>В прошлый раз</h2>
          <button type="button" className="ov-node" onClick={() => onTab('sessions')}><span className="ov-t">{past}</span></button>
        </li>
      )}
      {since && (
        <li className="ds-card ds-card--tile">
          <h2>{past ? 'С тех пор' : 'С прошлой встречи'}</h2>
          <button type="button" className="ov-node" onClick={() => onTab('client_notes')}>
            {since.word && <><Spark points={since.points} /><span className="ov-t">{since.word}</span></>}
            {since.entry && <span className="ov-quote">«{since.entry}»</span>}
          </button>
        </li>
      )}
      {children}
    </ul>
  );
}
