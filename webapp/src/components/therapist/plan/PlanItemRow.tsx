import { useState, type ReactNode } from 'react';
import type { PlanItem, PlanStatus } from '../../../../../shared/src/therapy/plan/planItem';
import { MMIcon } from '../../modeMapIcons';
import { PlanItemForm } from './PlanItemForm'; import { PlanItemText } from './PlanItemText';
import type { PlanSourceLink } from './planSource';
import { RowMoreMenu } from './RowMoreMenu';
import { StatusMenu } from './PlanRowMenus';
import { canAssign, taskBadgeText, type PhaseOption } from './planModel';
import { rowClass, rowDragProps } from './planRowProps';

interface Props {
  item: PlanItem;
  busy: boolean;
  /** Откуда пункт (planSourceLink); null — пункт свой или тексты справочника не приехали. */
  sourceLink: PlanSourceLink | null;
  work?: ReactNode;
  onSetStatus: (status: PlanStatus) => void;
  onOpenSource: () => void;
  onAssign: () => void;
  /** Задание создано, но отметка в пункте не дошла: вместо «Дать заданием» — повтор отметки. */
  linkPending: boolean; onRetryLink: () => void;
  onSaveText: (text: string) => Promise<boolean>;
  onDelete: () => void;
  /** Есть ли сосед в рубрике выше / ниже; оба false — пункт в рубрике один, стрелок нет. */
  canUp: boolean; canDown: boolean;
  onMove: (dir: -1 | 1) => void;
  /** Фазы пути: есть — в меню «···» перенос в фазу и у строки перетаскивание; нет (раскладка «По каналам») — ни того, ни другого. */
  phases?: PhaseOption[];
  onSetPhase?: (phaseId: number | null) => void;
}

/** Пункт плана строкой: serif-текст и тихая строка под ним (откуда, задание, работали), справа статус точкой и словом (тап — меню из пяти) и тихие действия. */
export function PlanItemRow({ item, busy, sourceLink, work, onSetStatus, onOpenSource, onAssign, linkPending, onRetryLink, onSaveText, onDelete, canUp, canDown, onMove, phases, onSetPhase }: Props) {
  const [editing, setEditing] = useState(false);
  const assignable = !editing && canAssign(item) && !linkPending;
  const badge = taskBadgeText(item);
  return (
    <div className={rowClass(item.status)} {...rowDragProps(item.id, !!phases && !editing)}>
      <div className="pl-body">
        {editing ? (
          <PlanItemForm initial={item.text} busy={busy} onSave={onSaveText} onClose={() => setEditing(false)} />
        ) : (
          <PlanItemText text={item.text} onOpen={sourceLink?.open ? onOpenSource : undefined} />
        )}
        {linkPending && (
          <div className="pl-meta" role="alert">
            <span className="tb-error">Задание создано, но не отметилось в плане</span>
            <button type="button" className="ds-link pl-source" disabled={busy} onClick={onRetryLink}>Повторить</button>
          </div>
        )}
        {!editing && (sourceLink || badge || work || assignable) && (
          <div className="pl-meta pl-tags">
            {sourceLink?.open && <button type="button" className="ds-link pl-source" onClick={onOpenSource}>Из справочника: {sourceLink.title} →</button>}
            {sourceLink && !sourceLink.open && <span>Из справочника: {sourceLink.title}{sourceLink.changed && ' · раздел изменился'}</span>}
            {badge && <span>{badge}</span>}
            {work}
            {assignable && <button type="button" className="ds-link pl-source pl-assign" disabled={busy} onClick={onAssign}>Дать заданием</button>}
          </div>
        )}
      </div>
      {!editing && <StatusMenu status={item.status} busy={busy} onPick={onSetStatus} />}
      {!editing && (
        <div className="pl-acts">
          {(canUp || canDown) && (
            <>
              <button type="button" className="ds-btn ds-btn--icon tb-del" aria-label="Поднять выше" disabled={busy || !canUp} onClick={() => onMove(-1)}><MMIcon name="caret" size={16} style={{ transform: 'rotate(180deg)' }} /></button>
              <button type="button" className="ds-btn ds-btn--icon tb-del" aria-label="Опустить ниже" disabled={busy || !canDown} onClick={() => onMove(1)}><MMIcon name="caret" size={16} /></button>
            </>
          )}
          <RowMoreMenu item={item} busy={busy} onEdit={() => setEditing(true)} onDelete={onDelete} phases={phases} onSetPhase={onSetPhase} onSetStatus={onSetStatus} />
        </div>
      )}
    </div>
  );
}
