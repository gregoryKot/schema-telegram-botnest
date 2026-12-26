import { PAPER_HUE } from '../../../../shared/src/theme/entityLook';
import { hueStyle } from '../../lib/tone';
import { SignArt } from '../art/SignArt';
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

/** Дорожка «В прошлый раз → С тех пор → Сегодня»: узел без данных не рисуется, линия кончается на последнем. */
export function OverviewTrail({ past, since, next, onTab }: Props) {
  if (!past && !since && !next) return null;
  return (
    <ol className="ov-seq">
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
      {next && (
        <li className="is-now">
          <h2>{next.title}</h2>
          {next.text ? (
            <button type="button" className={`pp-paper ov-now${isLongPlan(next.text) ? ' is-long' : ''}`} style={hueStyle(PAPER_HUE.sand)} onClick={() => onTab('plan')}>
              <SignArt sign="rescript" size="row" />
              <span className="ov-now-text">{next.text}</span>
            </button>
          ) : (
            <button type="button" className="ds-link ov-link" onClick={() => onTab('plan')}>{next.action}</button>
          )}
        </li>
      )}
    </ol>
  );
}
