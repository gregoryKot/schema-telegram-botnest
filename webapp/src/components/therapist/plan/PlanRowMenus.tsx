import { useRef, type CSSProperties } from 'react';
import { PLAN_STATUSES, type PlanItem, type PlanStatus } from '../../../../../shared/src/therapy/plan/planItem';
import { Dropdown } from '../../Dropdown';
import { useMenuPick } from '../../useMenuPick';
import { PlanPickMenu } from './PlanPickMenu';
import { PLAN_STATUS_HUE, statusLabel, type PhaseOption } from './planModel';

/** Статус — ярлык на бумаге (зона нажатия 44 — у кнопки вокруг): тап открывает меню из пяти статусов. */
export function StatusMenu({ status, busy, onPick }: { status: PlanStatus; busy: boolean; onPick: (s: PlanStatus) => void }) {
  const label = statusLabel(status);
  return (
    <PlanPickMenu
      className={`pl-status pl-status--${status}`} disabled={busy} label={`Статус: ${label}. Выбрать`}
      current={status} onPick={(s) => s !== status && onPick(s)} options={PLAN_STATUSES.map((s) => ({ value: s, label: statusLabel(s) }))}
    >
      <span className="pp-tag" style={{ '--h': PLAN_STATUS_HUE[status] ?? PLAN_STATUS_HUE.planned } as CSSProperties}>{label}<span aria-hidden> ▾</span></span>
    </PlanPickMenu>
  );
}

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
  const { open, setOpen, btnRef, pick } = useMenuPick();
  const wrapRef = useRef<HTMLSpanElement>(null);
  const targets = phases && onSetPhase ? [...phases.map((p) => ({ id: p.id as number | null, name: p.name })), { id: null, name: 'Без фазы' }] : [];
  return (
    <span ref={wrapRef} className="pl-menu-anchor">
      <button
        ref={btnRef} type="button" className="ds-btn ds-btn--icon tb-del pl-more" disabled={busy} aria-label={`Действия с пунктом «${item.text}»`}
        aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}
      >
        <span aria-hidden>···</span>
      </button>
      {open && (
        <Dropdown anchorRef={wrapRef} onClose={() => setOpen(false)} role="menu" label="Действия с пунктом" className="pl-menu" portal>
          <button type="button" role="menuitem" className="ds-menu-item pl-menu-item" onClick={pick(onEdit)}>
            <span className="pl-menu-mark" aria-hidden />Изменить текст
          </button>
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
          <button type="button" role="menuitem" className="ds-menu-item pl-menu-item" onClick={pick(onDelete)}>
            <span className="pl-menu-mark" aria-hidden />Удалить пункт
          </button>
        </Dropdown>
      )}
    </span>
  );
}
