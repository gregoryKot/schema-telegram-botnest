import type { ReactNode } from 'react';
import { PAPER_HUE } from '../../../../../../shared/src/theme/signKeys';
import { hueStyle } from '../../../../lib/tone';
import { MMIcon } from '../../../modeMapIcons';
import type { PhaseOption } from '../planModel';
import type { RenderPlanRow } from '../planRows';
import { PathOverdueNote } from './PathOverdueNote';
import { PhaseAddItem } from './PhaseAddItem';
import { usePhaseDrop } from './phaseDrop';
import type { PhaseRow } from './pathView';
import { phaseItemsLabel } from './phaseItemsLabel';
import { phaseWhen } from './pathTerm';

interface Props {
  row: PhaseRow;
  /** Раскрыта на телефоне; в дорожках раскрыты все (CSS). */
  open: boolean;
  onToggle: () => void;
  busy: boolean;
  renderRow: RenderPlanRow;
  onCriterion: (n: number) => void;
  onAction: () => void;
  onShift: (weeks: number) => void;
  /** Кнопки правки фазы — строкой в конце раскрытой фазы. */
  tools?: ReactNode;
  /** Все фазы пути — для «В фазу…» у строк. */
  phases: PhaseOption[];
  /** Строку плана бросили на карточку. */
  onDropItem: (itemId: number) => void;
  onAddItem: (text: string) => Promise<boolean>;
  addBusy: boolean;
}

const ACTION_LABEL = { start: 'Начать фазу', advance: 'Завершить и перейти к следующей', finish: 'Завершить фазу' } as const;

/** Фаза на ленте: номер, срок с примерными датами, ярлык; выделена одна текущая (лист-опора с прогрессом), остальные — блоки между линиями. */
export function PathPhaseCard({ row, open, onToggle, busy, renderRow, onCriterion, onAction, onShift, tools, phases, onDropItem, onAddItem, addBusy }: Props) {
  const drop = usePhaseDrop(onDropItem);
  const { phase, tpl, progress } = row;
  const criteria = tpl?.transition ?? [];
  const surface = row.current ? 'pp-leaf pp-leaf--anchor is-current' : 'pp-block';
  const when = [phaseWhen(phase.weeks, row.dates, tpl?.sessionsHint), !open && row.items.length > 0 ? phaseItemsLabel(row.items.length) : ''].filter(Boolean).join(' · ');
  return (
    <article className={`${surface} ph-card${row.done ? ' is-done' : ''}${open ? ' is-open' : ''}${drop.over ? ' is-drop' : ''}`} {...drop.props}>
      <header className="ph-head">
        <span className="ph-num" aria-hidden>{row.index + 1}</span>
        <div className="ph-title">
          <h3 className="ds-h3 ph-name">{phase.name}</h3>
          <div className="ph-when">{when}</div>
          {row.current && <span className="pp-tag ph-flag" style={hueStyle(PAPER_HUE.rose)}>мы здесь</span>}
          {row.done && <span className="pp-tag ph-flag" style={hueStyle(PAPER_HUE.sage)}>пройдена</span>}
        </div>
        <div className="ph-tools">
          <button
            type="button" className="ds-btn ds-btn--icon tb-del ph-toggle" aria-expanded={open}
            aria-label={open ? `Свернуть фазу «${phase.name}»` : `Раскрыть фазу «${phase.name}»`} onClick={onToggle}
          >
            <MMIcon name="caret" size={16} />
          </button>
        </div>
      </header>
      {progress && progress.total > 0 && (
        <div className="ph-progress">
          <span>сделано {progress.done} из {progress.total}</span>
          {row.current && <div className="ph-bar" aria-hidden><span style={{ width: `${Math.round((progress.share ?? 0) * 100)}%` }} /></div>}
        </div>
      )}
      <div className="ph-body">
        {row.overdue && <PathOverdueNote overdue={row.overdue} busy={busy} onShift={onShift} />}
        {phase.goal && <p className="ph-goal">{phase.goal}</p>}
        {row.items.length > 0 && <div className="pl-list ph-items">{row.items.map((item) => renderRow(item, undefined, phases))}</div>}
        <PhaseAddItem busy={addBusy} onAdd={onAddItem} />
        {criteria.length > 0 && (
          <fieldset className="ph-set">
            <legend className="ds-label">Критерии перехода</legend>
            {criteria.map((text, n) => (
              <label key={text} className="ph-check">
                <input type="checkbox" checked={phase.criteriaDone.includes(n)} disabled={busy} onChange={() => onCriterion(n)} />
                <span>{text}</span>
              </label>
            ))}
          </fieldset>
        )}
        {tpl && tpl.mistakes.length > 0 && (
          <details className="ph-mistakes">
            <summary>Частые ошибки</summary>
            <ul>{tpl.mistakes.map((m) => <li key={m}>{m}</li>)}</ul>
          </details>
        )}
        {row.action && (
          <div className="ph-action">
            <button
              type="button" className={`ds-btn ds-btn--sm${row.action === 'start' ? '' : ' ds-btn--secondary'}`}
              disabled={busy} aria-busy={busy || undefined} onClick={onAction}
            >
              {ACTION_LABEL[row.action]}
            </button>
            {row.action !== 'start' && criteria.length > 0 && <span className="ds-sub">отмечено {row.criteriaDone} из {criteria.length}</span>}
          </div>
        )}
        {tools}
      </div>
    </article>
  );
}
