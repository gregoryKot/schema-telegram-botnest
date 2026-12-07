import { useState, type ReactNode } from 'react';
import type { PlanItem, PlanStatus } from '../../../../../shared/src/therapy/plan/planItem';
import { MMIcon } from '../../modeMapIcons';
import { PlanItemForm } from './PlanItemForm'; import { PlanItemText } from './PlanItemText';
import type { PlanSourceLink } from './planSource';
import { RowMoreMenu } from './RowMoreMenu';
import { StatusMenu } from './PlanRowMenus';
import { canAssign, isQuietStatus, taskBadgeText, type PhaseOption } from './planModel';
import { rowDragProps } from './planRowProps';
import { BlankRow } from '../blank/BlankRow';

interface Props {
  item: PlanItem;
  busy: boolean; focus?: boolean; // пункт из адреса (?item=): подсвечен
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

/** Пункт плана строкой «бланка»: serif-текст, тихая строка под ним (откуда, задание, работали), справа статус словом (тап — меню из пяти) и тихие действия. */
export function PlanItemRow({ item, busy, focus, sourceLink, work, onSetStatus, onOpenSource, onAssign, linkPending, onRetryLink, onSaveText, onDelete, canUp, canDown, onMove, phases, onSetPhase }: Props) {
  const [editing, setEditing] = useState(false);
  const assignable = !editing && canAssign(item) && !linkPending, badge = taskBadgeText(item);
  if (editing) return <div className="pl-item pl-item--edit"><PlanItemForm initial={item.text} busy={busy} onSave={onSaveText} onClose={() => setEditing(false)} /></div>;
  const hasTags = sourceLink || badge || work || assignable;
  const sub = (linkPending || hasTags) && (
    <>
      {linkPending && (
        <span className="pl-meta" role="alert">
          <span className="tb-error">Задание создано, но не отметилось в плане</span><button type="button" className="ds-link pl-source" disabled={busy} onClick={onRetryLink}>Повторить</button>
        </span>
      )}
      {hasTags && (
        <span className="pl-meta pl-tags">
          {sourceLink?.open && <button type="button" className="ds-link pl-source" onClick={onOpenSource}>Из справочника: {sourceLink.title} →</button>}
          {sourceLink && !sourceLink.open && <span>Из справочника: {sourceLink.title}{sourceLink.changed && ' · раздел изменился'}</span>}
          {badge && <span>{badge}</span>}
          {work}
          {assignable && <button type="button" className="ds-link pl-source pl-assign" disabled={busy} onClick={onAssign}>Дать заданием</button>}
        </span>
      )}
    </>
  );
  return (
    <BlankRow
      className={focus ? 'pl-item pl-item--focus' : 'pl-item'} rowProps={rowDragProps(item.id, !!phases)} done={item.status === 'done' || isQuietStatus(item.status)}
      title={<PlanItemText text={item.text} onOpen={sourceLink?.open ? onOpenSource : undefined} />} sub={sub || undefined}
      right={<StatusMenu status={item.status} busy={busy} onPick={onSetStatus} />}
      actions={(
        <>
          {(canUp || canDown) && (
            <>
              <button type="button" className="ds-btn ds-btn--icon tb-del" aria-label="Поднять выше" disabled={busy || !canUp} onClick={() => onMove(-1)}><MMIcon name="caret" size={16} style={{ transform: 'rotate(180deg)' }} /></button>
              <button type="button" className="ds-btn ds-btn--icon tb-del" aria-label="Опустить ниже" disabled={busy || !canDown} onClick={() => onMove(1)}><MMIcon name="caret" size={16} /></button>
            </>
          )}
          <RowMoreMenu item={item} busy={busy} onEdit={() => setEditing(true)} onDelete={onDelete} phases={phases} onSetPhase={onSetPhase} />
        </>
      )}
    />
  );
}
