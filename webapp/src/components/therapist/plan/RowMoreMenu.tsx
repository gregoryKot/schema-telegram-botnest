import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import { RowMenu, RowMenuItem } from '../../RowMenu';
import type { PhaseOption } from './planModel';

interface MoreProps {
  item: PlanItem;
  busy: boolean;
  onEdit: () => void;
  onDelete: () => void;
  /** Фазы пути: есть — в меню перенос «В фазу», текущая отмечена; нет (раскладка «По каналам») — без переноса. */
  phases?: PhaseOption[];
  onSetPhase?: (phaseId: number | null) => void;
}

/** «···» у пункта: изменить текст, перенести в фазу, удалить — редкие действия не теснят строку. */
export function RowMoreMenu({ item, busy, onEdit, onDelete, phases, onSetPhase }: MoreProps) {
  const targets = phases && onSetPhase ? [...phases.map((p) => ({ id: p.id as number | null, name: p.name })), { id: null, name: 'Без фазы' }] : [];
  return (
    <RowMenu label={`Действия с пунктом «${item.text}»`} menuLabel="Действия с пунктом" busy={busy}>
      {(pick) => (
        <>
          <RowMenuItem onClick={pick(onEdit)}>Изменить текст</RowMenuItem>
          {targets.length > 0 && <div className="ds-label pl-menu-label" aria-hidden>В фазу</div>}
          {targets.map((t) => (
            <button
              key={String(t.id)} type="button" role="menuitemradio" aria-checked={t.id === item.phaseId}
              className={`ds-menu-item pl-menu-item${t.id === item.phaseId ? ' is-current' : ''}`}
              onClick={pick(() => { if (t.id !== item.phaseId) onSetPhase?.(t.id); })}
            >
              <span className="pl-menu-mark" aria-hidden>{t.id === item.phaseId ? '✓' : ''}</span>{t.name}
            </button>
          ))}
          <RowMenuItem onClick={pick(onDelete)}>Удалить пункт</RowMenuItem>
        </>
      )}
    </RowMenu>
  );
}
