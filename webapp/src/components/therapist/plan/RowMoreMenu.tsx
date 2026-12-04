import { PLAN_STATUSES, type PlanItem, type PlanStatus } from '../../../../../shared/src/therapy/plan/planItem';
import { RowMenu, RowMenuItem } from '../../RowMenu';
import { statusLabel, type PhaseOption } from './planModel';
import { PlanRadioItem } from './PlanPickMenu';

interface MoreProps {
  item: PlanItem;
  busy: boolean;
  onEdit: () => void;
  onDelete: () => void;
  /** Фазы пути: есть — в меню перенос «В фазу», текущая отмечена; нет (раскладка «По каналам») — без переноса. */
  phases?: PhaseOption[];
  onSetPhase?: (phaseId: number | null) => void;
  /** Статус — в меню только на телефоне (pl-menu-phone): там точка-статус у строки скрыта. */
  onSetStatus: (status: PlanStatus) => void;
}

/** «···» у пункта: изменить текст, (на телефоне) статус, перенести в фазу, удалить — редкие действия не теснят строку. */
export function RowMoreMenu({ item, busy, onEdit, onDelete, phases, onSetPhase, onSetStatus }: MoreProps) {
  const targets = phases && onSetPhase ? [...phases.map((p) => ({ id: p.id as number | null, name: p.name })), { id: null, name: 'Без фазы' }] : [];
  return (
    <RowMenu label={`Действия с пунктом «${item.text}»`} menuLabel="Действия с пунктом" busy={busy}>
      {(pick) => (
        <>
          <RowMenuItem onClick={pick(onEdit)}>Изменить текст</RowMenuItem>
          <div className="ds-label pl-menu-label pl-menu-phone" aria-hidden>Статус</div>
          {PLAN_STATUSES.map((s) => (
            <PlanRadioItem key={s} checked={s === item.status} className=" pl-menu-phone" onClick={pick(() => { if (s !== item.status) onSetStatus(s); })}>{statusLabel(s)}</PlanRadioItem>
          ))}
          {targets.length > 0 && <div className="ds-label pl-menu-label" aria-hidden>В фазу</div>}
          {targets.map((t) => (
            <PlanRadioItem key={String(t.id)} checked={t.id === item.phaseId} onClick={pick(() => { if (t.id !== item.phaseId) onSetPhase?.(t.id); })}>{t.name}</PlanRadioItem>
          ))}
          <RowMenuItem onClick={pick(onDelete)}>Удалить пункт</RowMenuItem>
        </>
      )}
    </RowMenu>
  );
}
