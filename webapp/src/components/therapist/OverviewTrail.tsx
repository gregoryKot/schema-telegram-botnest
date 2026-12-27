import type { ClientTab } from './clientSheetTypes';
import { SPARK, type Since } from './overviewRecallModel';
import { isLongPlan } from './overviewTextFit';

interface Props {
  /** Последняя фраза прошлой сессии; нет — ''. */
  past: string;
  since: Since | null;
  /** «Сегодня» или «Дальше»; text null — пунктов в работе нет (тогда ссылка action); весь узел null — не рисуется. */
  next: { title: string; text: string | null; action: string } | null;
  onTab: (tab: ClientTab) => void;
}

function Spark({ points }: { points: Since['points'] }) {
  const [x, y] = points[points.length - 1];
  return (
    <svg className="ov-spark" viewBox={`0 0 ${SPARK.width} ${SPARK.height}`} aria-hidden="true">
      <polyline points={points.map((p) => p.join(',')).join(' ')} />
      <circle cx={x} cy={y} r="4" />
    </svg>
  );
}

/** «Сегодня» первым (акцентное поле), под ним «В прошлый раз» и «С тех пор»; узел без данных не рисуется. */
export function OverviewTrail({ past, since, next, onTab }: Props) {
  if (!past && !since && !next) return null;
  return (
    <ol className="ov-seq">
      {next && (
        <li className={next.text ? 'is-now' : 'is-now is-bare'}>
          <h2>{next.title}</h2>
          {next.text ? (
            <button type="button" className={`ov-now${isLongPlan(next.text) ? ' is-long' : ''}`} onClick={() => onTab('plan')}>
              <span className="ov-now-text">{next.text}</span>
            </button>
          ) : (
            <>
              <p className="ov-none">Дел пока нет</p>
              <button type="button" className="ds-btn ov-link" onClick={() => onTab('plan')}>{next.action}</button>
            </>
          )}
        </li>
      )}
      {past && (
        <li>
          <h2>В прошлый раз</h2>
          <button type="button" className="ov-node" onClick={() => onTab('sessions')}><span className="ov-t">{past}</span></button>
        </li>
      )}
      {since && (
        <li>
          <h2>{past ? 'С тех пор' : 'С прошлой встречи'}</h2>
          <button type="button" className="ov-node" onClick={() => onTab('client_notes')}>
            {since.word && <><Spark points={since.points} /><span className="ov-t">{since.word}</span></>}
            {since.entry && <span className="ov-quote">«{since.entry}»</span>}
          </button>
        </li>
      )}
    </ol>
  );
}
