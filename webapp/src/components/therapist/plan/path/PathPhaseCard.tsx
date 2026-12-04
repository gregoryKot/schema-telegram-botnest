import type { ReactNode } from 'react';
import { PAPER_HUE } from '../../../../../../shared/src/theme/signKeys';
import { hueStyle } from '../../../../lib/tone';
import type { PhaseOption } from '../planModel';
import type { RenderPlanRow } from '../planRows';
import { PathOverdueNote } from './PathOverdueNote';
import { PhaseAddItem } from './PhaseAddItem';
import { usePhaseDrop } from './phaseDrop';
import type { PhaseRow } from './pathView';
import { phaseFoldSub, phaseLeafMeta } from './pathHeadText';
import { PhaseFoldHead } from './PhaseFoldHead';

interface Props {
  row: PhaseRow;
  /** Сколько фаз в пути — для «фаза 2 из 5». */
  total: number;
  /** Свёрнутая фаза раскрыта; лист текущей раскрыт всегда. */
  open: boolean;
  onToggle: () => void;
  busy: boolean;
  renderRow: RenderPlanRow;
  onCriterion: (n: number) => void;
  onAction: () => void;
  onShift: (weeks: number) => void;
  /** Меню «⋯» правки фазы: у листа — справа сверху, у свёрнутой — внизу раскрытой. */
  tools?: ReactNode;
  /** Все фазы пути — для «В фазу…» у строк. */
  phases: PhaseOption[];
  /** Строку плана бросили на фазу. */
  onDropItem: (itemId: number) => void;
  onAddItem: (text: string) => Promise<boolean>;
  addBusy: boolean;
}

const ACTION_LABEL = { start: 'Начать фазу', advance: 'Завершить и перейти к следующей', finish: 'Завершить фазу' } as const;

/** Содержимое фазы: пункты строками, «+ Свой пункт», критерии перехода, «Частые ошибки» и кнопка перехода. */
function PhaseBody({ row, busy, renderRow, onCriterion, onAction, onShift, phases, onAddItem, addBusy, tools }: Omit<Props, 'total' | 'open' | 'onToggle' | 'onDropItem'>) {
  const { phase, tpl } = row;
  const criteria = tpl?.transition ?? [];
  return (
    <>
      {row.overdue && <PathOverdueNote overdue={row.overdue} busy={busy} onShift={onShift} />}
      {phase.goal && <p className="ph-goal">{phase.goal}</p>}
      {row.items.length > 0 && <div className="pl-list ph-items">{row.items.map((item) => renderRow(item, undefined, phases))}</div>}
      <PhaseAddItem busy={addBusy} onAdd={onAddItem} />
      {criteria.length > 0 && (
        <fieldset className="ph-set">
          <legend className="ds-label">Критерии перехода · {row.criteriaDone} из {criteria.length}</legend>
          {criteria.map((text, n) => (
            <label key={text} className="ph-check">
              <input type="checkbox" checked={phase.criteriaDone.includes(n)} disabled={busy} onChange={() => onCriterion(n)} />
              <span>{text}</span>
            </label>
          ))}
        </fieldset>
      )}
      {((tpl?.mistakes.length ?? 0) > 0 || row.action || tools) && (
        <div className="ph-foot">
          {tpl && tpl.mistakes.length > 0 && (
            <details className="ph-mistakes">
              <summary>Частые ошибки</summary>
              <ul>{tpl.mistakes.map((m) => <li key={m}>{m}</li>)}</ul>
            </details>
          )}
          {row.action && (
            <button
              type="button" className={`ds-btn ds-btn--sm ph-action${row.action === 'start' ? '' : ' ds-btn--secondary'}`}
              disabled={busy} aria-busy={busy || undefined} onClick={onAction}
            >
              {ACTION_LABEL[row.action]}
            </button>
          )}
          {tools}
        </div>
      )}
    </>
  );
}

/** Фаза пути: текущая — цветной лист «Мы здесь», остальные — свёрнутые строки с номером, шевроном и подписью. */
export function PathPhaseCard({ total, open, onToggle, onDropItem, ...rest }: Props) {
  const drop = usePhaseDrop(onDropItem);
  const { row, tools } = rest;
  const { phase } = row;
  const dropCls = drop.over ? ' is-drop' : '';
  if (row.current) {
    return (
      <article className={`ph-leaf ph-card is-current is-open${dropCls}`} style={hueStyle(PAPER_HUE.rose)} {...drop.props}>
        <header className="ph-leaf-top">
          <div className="ph-title">
            <span className="ds-label">Мы здесь · фаза {row.index + 1} из {total}</span>
            <h3 className="ph-name">{phase.name}</h3>
            <div className="ph-when">{phaseLeafMeta(row)}</div>
          </div>
          {tools}
        </header>
        <div className="ph-body"><PhaseBody {...rest} tools={undefined} /></div>
      </article>
    );
  }
  return (
    <article className={`tcp-fold ph-fold ph-card${row.done ? ' is-done' : ''}${open ? ' is-open' : ''}${dropCls}`} {...drop.props}>
      <PhaseFoldHead num={row.index + 1} name={phase.name} sub={phaseFoldSub(row)} open={open} onToggle={onToggle} what={`фазу «${phase.name}»`} />
      <div className="ph-body"><PhaseBody {...rest} /></div>
    </article>
  );
}
