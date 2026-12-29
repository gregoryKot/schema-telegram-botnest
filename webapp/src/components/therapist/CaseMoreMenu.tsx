// «⋯» с редкими действиями листов случая («Весь случай», «Схема случая»).
import { useRef, useState } from 'react';
import { Dropdown } from '../Dropdown';

export interface MoreAction { label: string; run: () => void; disabled?: boolean }

export function CaseMoreMenu({ actions }: { actions: MoreAction[] }) {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLDivElement>(null);
  return (
    <div ref={anchor}>
      <button type="button" className="ds-btn ds-btn--icon" aria-label="Ещё действия" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>⋯</button>
      {open && (
        <Dropdown anchorRef={anchor} onClose={() => setOpen(false)} role="menu" label="Ещё действия">
          {actions.map((a) => (
            <button key={a.label} type="button" role="menuitem" className="ds-menu-item" disabled={a.disabled} onClick={() => { setOpen(false); a.run(); }}>{a.label}</button>
          ))}
        </Dropdown>
      )}
    </div>
  );
}
