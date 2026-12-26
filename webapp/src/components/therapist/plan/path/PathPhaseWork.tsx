import type { ReactNode } from 'react';
import { BlankRows } from '../../blank/BlankRow';
import { BlankSection } from '../../blank/BlankSection';
import type { PhaseOption } from '../planModel';
import type { RenderPlanRow } from '../planRows';
import { PathOverdueNote } from './PathOverdueNote';
import { PhaseAddItem } from './PhaseAddItem';
import type { PhaseRow } from './pathView';

interface Props {
  row: PhaseRow;
  busy: boolean;
  renderRow: RenderPlanRow;
  /** Все фазы пути — для «В фазу…» у строк. */
  phases: PhaseOption[];
  onCriterion: (n: number) => void;
  onAction: () => void;
  onShift: (weeks: number) => void;
  onAddItem: (text: string) => Promise<boolean>;
  addBusy: boolean;
  /** Меню «⋯» правки фазы. */
  tools: ReactNode;
}

const ACTION_LABEL = { start: 'Начать фазу', advance: 'Завершить и перейти к следующей', finish: 'Завершить фазу', reopen: 'Вернуть в работу' } as const;

/** Выбранная фаза (по умолчанию текущая): пункты и переход слева, критерии перехода и частые ошибки справа. */
export function PathPhaseWork({ row, busy, renderRow, phases, onCriterion, onAction, onShift, onAddItem, addBusy, tools }: Props) {
  const { phase, tpl } = row;
  const criteria = tpl?.transition ?? [];
  const mistakes = tpl?.mistakes ?? [];
  return (
    <div className="tcp-blank tcp-blank--lead">
      <BlankSection sign="scales" title={row.current ? 'Сейчас в работе' : 'Пункты фазы'} meta={row.items.length > 0 ? row.items.length : undefined}>
        <div className="ph-work">
          {row.overdue && <PathOverdueNote overdue={row.overdue} busy={busy} onShift={onShift} />}
          {phase.goal && <p className="ph-goal">{phase.goal}</p>}
          {row.items.length > 0 && <BlankRows>{row.items.map((item) => renderRow(item, undefined, phases))}</BlankRows>}
          <PhaseAddItem busy={addBusy} onAdd={onAddItem} />
          <div className="ph-foot">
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
        </div>
      </BlankSection>
      {(criteria.length > 0 || mistakes.length > 0) && (
        <div className="tcp-blank-col">
          {criteria.length > 0 && (
            <BlankSection sign="check" title="Критерии перехода" meta={`${row.criteriaDone} из ${criteria.length}`}>
              <div role="group" aria-label="Критерии перехода" className="ph-set">
                {criteria.map((text, n) => (
                  <label key={text} className="ph-check">
                    <input type="checkbox" checked={phase.criteriaDone.includes(n)} disabled={busy} onChange={() => onCriterion(n)} />
                    <span>{text}</span>
                  </label>
                ))}
              </div>
            </BlankSection>
          )}
          {mistakes.length > 0 && (
            <details className="ph-mistakes">
              <summary>Частые ошибки</summary>
              <ul>{mistakes.map((m) => <li key={m}>{m}</li>)}</ul>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
