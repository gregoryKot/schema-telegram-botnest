import type { ReactNode } from 'react';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import { RowMenu, RowMenuItem } from '../../RowMenu';
import type { PhaseOption } from './planModel';

interface MoreProps {
  item: PlanItem;
  busy: boolean;
  onEdit: () => void;
  onDelete: () => void;
  /** «Дать заданием» — только у невыданного пункта «Между сессиями». */
  onAssign?: () => void;
  /** Фазы пути: есть — в меню перенос «В фазу», текущая отмечена; нет — без переноса. */
  phases?: PhaseOption[];
  onSetPhase?: (phaseId: number | null) => void;
}

/** «···» у пункта: изменить текст, перенести в фазу, удалить — редкие действия не теснят строку. */
export function RowMoreMenu({ item, busy, onEdit, onDelete, onAssign, phases, onSetPhase }: MoreProps) {
  const targets = phases && onSetPhase ? [...phases.map((p) => ({ id: p.id as number | null, name: p.name })), { id: null, name: 'Без фазы' }] : [];
  return (
    <RowMenu label={`Действия с пунктом «${item.text}»`} menuLabel="Действия с пунктом" busy={busy}>
      {(pick) => (
        <>
          <RowMenuItem onClick={pick(onEdit)}>Изменить текст</RowMenuItem>
          {targets.length > 0 && <div className="ds-label pl-menu-label" aria-hidden>В фазу</div>}
          {targets.map((t) => (
            <PlanRadioItem key={String(t.id)} checked={t.id === item.phaseId} onClick={pick(() => { if (t.id !== item.phaseId) onSetPhase?.(t.id); })}>{t.name}</PlanRadioItem>
          ))}
          {onAssign && <RowMenuItem onClick={pick(onAssign)}>Дать заданием</RowMenuItem>}
          <RowMenuItem onClick={pick(onDelete)}>Удалить пункт</RowMenuItem>
        </>
      )}
    </RowMenu>
  );
}

/** Пункт-выбор меню (menuitemradio): галочка у отмеченного. */
function PlanRadioItem({ checked, onClick, children }: { checked: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" role="menuitemradio" aria-checked={checked} className={`ds-menu-item pl-menu-item${checked ? ' is-current' : ''}`} onClick={onClick}>
      <span className="pl-menu-mark" aria-hidden>{checked ? '✓' : ''}</span>{children}
    </button>
  );
}
