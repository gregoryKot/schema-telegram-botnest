import type { ReactNode } from 'react';
import type { PhaseRow } from '../path/pathView';
import { shortPhaseName } from './sessionModel';

const stateOf = (row: PhaseRow) => (row.done ? 'done' : row.current ? 'now' : 'ahead');
const STATE_WORD = { done: 'пройдена', now: 'идёт сейчас', ahead: 'впереди' } as const;

/** Лента фаз: отрезки «пройдена / идёт / впереди», справа «···». Нажатие показывает фазу. */
export function PhaseStrip({ rows, shownId, onPick, menu }: {
  rows: PhaseRow[]; shownId: number | null; onPick: (id: number) => void; menu: ReactNode;
}) {
  return (
    <div className="ps-strip">
      <ol className="ps-segs" aria-label="Фазы пути">
        {rows.map((r) => {
          const state = stateOf(r);
          return (
            <li key={r.phase.id}>
              <button
                type="button" className={`ps-seg is-${state}${r.phase.id === shownId ? ' is-shown' : ''}`}
                aria-current={r.current ? 'step' : undefined} aria-pressed={r.phase.id === shownId}
                aria-label={`Фаза ${r.index + 1} из ${rows.length}: ${r.phase.name}, ${STATE_WORD[state]}`}
                onClick={() => onPick(r.phase.id)}
              >
                <i aria-hidden />
                <span className="ps-seg-name">{r.done ? '✓ ' : ''}{shortPhaseName(r.phase, r.tpl)}</span>
              </button>
            </li>
          );
        })}
      </ol>
      {menu}
    </div>
  );
}
