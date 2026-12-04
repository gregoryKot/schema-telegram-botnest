import { hueStyle } from '../../../lib/tone';
import { SignArt } from '../../art/SignArt';
import type { RecordRef } from './conceptTabModel';
import type { CycleCard } from './conceptCycleModel';

// Цикл случая — единственные цветные плашки «Коротко»: бумага группы той же насыщенности, что у листов «Обзора»
// (pp-paper + --h), знак группы справа; неузнанный шаг — тихая бумага. Узнанная плашка открывает лист записи.
export function ConceptCycle({ cards, onOpen }: { cards: CycleCard[]; onOpen: (ref: RecordRef) => void }) {
  return (
    <ol className="tcp-cycle">
      {cards.map((c, i) => {
        const body = (
          <>
            <span className="tcp-cycle-top">
              <span className="ds-label tcp-cycle-label">{c.label}</span>
              {c.look?.sign && <span className="tcp-cycle-sign" aria-hidden="true"><SignArt sign={c.look.sign} size="row" /></span>}
            </span>
            <span className="tcp-cycle-title">{c.title}</span>
            {c.sub && <span className="tcp-cycle-sub">{c.sub}</span>}
          </>
        );
        const cls = `tcp-cycle-card${c.look ? ' pp-paper' : ' tcp-cycle-card--plain'}`;
        const ref = c.ref;
        return (
          <li key={i} className="tcp-cycle-step">
            {ref
              ? <button type="button" className={cls} style={hueStyle(c.look?.hue)} onClick={() => onOpen(ref)}>{body}</button>
              : <div className={cls}>{body}</div>}
          </li>
        );
      })}
    </ol>
  );
}
