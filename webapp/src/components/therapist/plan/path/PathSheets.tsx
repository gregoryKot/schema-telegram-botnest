import { PAPER_HUE } from '../../../../../../shared/src/theme/signKeys';
import type { SignKey } from '../../../../../../shared/src/theme/entityLook';
import { hueStyle } from '../../../../lib/tone';
import { SignArt } from '../../../art/SignArt';
import { phaseSheetSub, phaseStatusWord } from './pathHeadText';
import { usePhaseDrop } from './phaseDrop';
import type { PhaseRow } from './pathView';

interface SheetProps {
  row: PhaseRow;
  /** Открыта в блоке «Сейчас в работе» ниже; у текущей фазы выбор не подчёркивается — она и так главная. */
  picked: boolean;
  onPick: () => void;
  onDropItem: (itemId: number) => void;
}

const LOOK: Record<'done' | 'current' | 'ahead', { hue: number; sign: SignKey }> = {
  done: { hue: PAPER_HUE.moss, sign: 'check' },
  current: { hue: PAPER_HUE.sky, sign: 'haven' },
  ahead: { hue: PAPER_HUE.straw, sign: 'horizon' },
};

/** Лист фазы: оттенок и знак по состоянию (пройдена, идёт, впереди); тап выбирает фазу, на лист можно бросить строку пункта. */
function PhaseSheet({ row, picked, onPick, onDropItem }: SheetProps) {
  const drop = usePhaseDrop(onDropItem);
  const look = LOOK[row.done ? 'done' : row.current ? 'current' : 'ahead'];
  const sub = phaseSheetSub(row);
  return (
    <article
      className={`pp-paper tcp-sheet-text ph-sheet${picked && !row.current ? ' is-picked' : ''}${drop.over ? ' is-drop' : ''}`}
      style={hueStyle(look.hue)} {...drop.props}
    >
      <button type="button" className="ph-sheet-pick" aria-pressed={picked} aria-current={row.current ? 'step' : undefined} onClick={onPick}>
        <span className="ph-eye"><SignArt sign={look.sign} size="row" />Фаза {row.index + 1} · {phaseStatusWord(row)}</span>
        <span className="ph-sheet-name">{row.phase.name}</span>
        {sub && <span className="ph-sheet-when">{sub}</span>}
      </button>
    </article>
  );
}

/** Ряд листов фаз пути: сверху видно, что пройдено, где идёт работа и что впереди. */
export function PathSheets({ rows, selectedId, onPick, onDropItem }: {
  rows: PhaseRow[]; selectedId: number | null; onPick: (id: number) => void; onDropItem: (phaseId: number, itemId: number) => void;
}) {
  return (
    <div className="ph-sheets">
      {rows.map((r) => (
        <PhaseSheet key={r.phase.id} row={r} picked={r.phase.id === selectedId} onPick={() => onPick(r.phase.id)} onDropItem={(itemId) => onDropItem(r.phase.id, itemId)} />
      ))}
    </div>
  );
}
