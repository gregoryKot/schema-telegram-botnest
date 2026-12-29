import { useRef } from 'react';
import { Dropdown } from './Dropdown';
import { useMenuPick } from './useMenuPick';

// Меню «⋯» с действиями «Переименовать» и «Удалить» (#906): одна механика для
// карточки клиента и карт режимов. Редкие действия живут в меню, а не иконками
// на виду. У ConceptTabHead своё меню на том же Dropdown.
export function RenameDeleteMenu({ label, deleteLabel, onRename, onDelete, deleteBusy, extraItems }: {
  label: string;
  deleteLabel: string;
  onRename: () => void;
  onDelete?: () => void;
  /** Удаление уже идёт — пункт недоступен. */
  deleteBusy?: boolean;
  /** Свои пункты над «Переименовать» (редкие действия экрана). */
  extraItems?: { label: string; onClick: () => void }[];
}) {
  const { open, setOpen, btnRef, pick } = useMenuPick();
  const wrapRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={wrapRef}>
      <button ref={btnRef} type="button" className="ds-btn ds-btn--icon" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(o => !o)}>⋯</button>
      {open && (
        <Dropdown anchorRef={wrapRef} align="end" onClose={() => setOpen(false)} role="menu" label={label}>
          {extraItems?.map(it => <button key={it.label} type="button" role="menuitem" className="ds-menu-item" onClick={pick(it.onClick)}>{it.label}</button>)}
          {extraItems && extraItems.length > 0 && <div role="separator" className="ds-menu-sep" />}
          <button type="button" role="menuitem" className="ds-menu-item" onClick={pick(onRename)}>Переименовать</button>
          {onDelete && <><div role="separator" className="ds-menu-sep" /><button type="button" role="menuitem" className="ds-menu-item is-danger" disabled={deleteBusy} onClick={pick(onDelete)}>{deleteLabel}</button></>}
        </Dropdown>
      )}
    </div>
  );
}
