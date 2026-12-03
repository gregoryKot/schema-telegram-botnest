import { useRef } from 'react';
import { Dropdown } from '../../Dropdown';
import { ConceptMenuItem as MenuItem } from './ConceptMenuItem';
import { useMenuPick } from '../../useMenuPick';
import type { ConceptExtra } from './conceptExtras';
import { CONCEPT_EXPORT_EMPTY } from '../../../../../shared/src/therapy/conceptExport';

// Меню «⋯» шапки вкладки «Концептуализация» (#879): экспорт, сверка с YSQ и история версий — редкие действия
// в одном меню, чтобы шапка не читалась как панель инструментов (картинка и холст — в листе схемы). Закрывается по выбору пункта.
export function ConceptMoreMenu({ onExport, exportEmpty, extras = [], onExtra }: {
  onExport: () => void; exportEmpty: boolean;
  extras?: { key: ConceptExtra; label: string }[]; onExtra?: (k: ConceptExtra) => void;
}) {
  const { open, setOpen, btnRef, pick } = useMenuPick();
  const wrapRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={wrapRef} className="tcp-more">
      <button
        ref={btnRef} type="button"
        className="ds-btn ds-btn--icon"
        aria-label="Ещё действия"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
      >
        ⋯
      </button>
      {open && (
        <Dropdown anchorRef={wrapRef} onClose={() => setOpen(false)} role="menu" label="Ещё действия" className="tcp-menu">
          <MenuItem icon="file" disabled={exportEmpty} hint={exportEmpty ? CONCEPT_EXPORT_EMPTY : undefined} onClick={pick(onExport)}>Экспорт текстом</MenuItem>
          {extras.map((x) => <MenuItem key={x.key} icon={x.key === 'ysq' ? 'check' : 'refresh'} onClick={pick(() => onExtra?.(x.key))}>{x.label}</MenuItem>)}
        </Dropdown>
      )}
    </div>
  );
}
