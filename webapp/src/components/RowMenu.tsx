import { useRef, type ReactNode } from 'react';
import { Dropdown } from './Dropdown';
import { useMenuPick } from './useMenuPick';

interface Props {
  /** Имя кнопки для скринридера: «Действия с заданием «…»». */
  label: string;
  /** Имя самого меню. */
  menuLabel: string;
  busy?: boolean;
  /** Пункты меню; pick закрывает меню и возвращает фокус кнопке до действия. */
  children: (pick: (fn: () => void) => () => void) => ReactNode;
}

/** «⋯» у строки списка: редкие и опасные действия живут в меню и не теснят строку. Стили — .pl-menu* (therapist-tabs.css). */
export function RowMenu({ label, menuLabel, busy, children }: Props) {
  const { open, setOpen, btnRef, pick } = useMenuPick();
  const wrapRef = useRef<HTMLSpanElement>(null);
  return (
    <span ref={wrapRef} className="pl-menu-anchor">
      <button
        ref={btnRef} type="button" className="ds-btn ds-btn--icon tb-del pl-more" disabled={busy} aria-label={label}
        aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}
      >
        <span aria-hidden>⋯</span>
      </button>
      {open && (
        <Dropdown anchorRef={wrapRef} align="end" onClose={() => setOpen(false)} role="menu" label={menuLabel} className="pl-menu" portal>
          {children(pick)}
        </Dropdown>
      )}
    </span>
  );
}

/** Пункт меню строки; checked задаёт пункт-отметку (галочка слева), без него — обычное действие. */
export function RowMenuItem({ onClick, checked, children }: { onClick: () => void; checked?: boolean; children: ReactNode }) {
  return (
    <button
      type="button" role={checked === undefined ? 'menuitem' : 'menuitemcheckbox'} aria-checked={checked}
      className={`ds-menu-item pl-menu-item${checked ? ' is-current' : ''}`} onClick={onClick}
    >
      {checked !== undefined && <span className="pl-menu-mark" aria-hidden>{checked ? '✓' : ''}</span>}{children}
    </button>
  );
}
