import { PAPER_HUE } from '../../../../../../shared/src/theme/signKeys';
import { hueStyle } from '../../../../lib/tone';
import { SignArt } from '../../../art/SignArt';
import { PhaseAddItem } from '../path/PhaseAddItem';

/** Новый клиент: ни пути, ни пунктов. */
export function PlanStart({ busy, onBuild, onAdd }: { busy: boolean; onBuild: () => void; onAdd: (text: string) => Promise<boolean> }) {
  return (
    <div className="ps">
      <section className="pp-paper ps-sheet ps-start" style={hueStyle(PAPER_HUE.sky)} aria-label="С чего начать?">
        <span className="ps-sheet-art" aria-hidden><SignArt sign="pattern_steps" size="row" /></span>
        <div>
          <h2 className="ps-title">С чего начать?</h2>
          <p className="ps-lead">Путь подскажет, что делать на сессии и когда идти дальше</p>
          <button type="button" className="ds-btn" disabled={busy} aria-busy={busy || undefined} onClick={onBuild}>Собрать путь</button>
        </div>
      </section>
      <div className="ps-start-own"><PhaseAddItem busy={busy} onAdd={onAdd} /></div>
    </div>
  );
}
