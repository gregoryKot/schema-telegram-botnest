import { useRef, type CSSProperties, type ReactNode } from 'react';
import { Dropdown } from '../../Dropdown';
import { useMenuPick } from '../../useMenuPick';

export interface PickOption<T> { value: T; label: string }

interface Props<T> {
  options: PickOption<T>[];
  /** Отмеченный вариант (menuitemradio). */
  current: T;
  onPick: (value: T) => void;
  /** Подпись меню для скринридера. */
  label: string;
  className: string; style?: CSSProperties; // style — тон ярлыка (`--h`) у кнопки статуса
  disabled?: boolean;
  /** Содержимое кнопки-якоря. */
  children: ReactNode;
}

/** Меню выбора одного из вариантов у кнопки (статус пункта, «В фазу…»): тот же Dropdown, что у «⋯». */
export function PlanPickMenu<T extends string | number | null>({ options, current, onPick, label, className, style, disabled, children }: Props<T>) {
  const { open, setOpen, btnRef, pick } = useMenuPick();
  const wrapRef = useRef<HTMLSpanElement>(null);
  return (
    <span ref={wrapRef} className="pl-menu-anchor">
      <button
        ref={btnRef} type="button" className={className} style={style} disabled={disabled} aria-label={label}
        aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}
      >
        {children}
      </button>
      {open && (
        <Dropdown anchorRef={wrapRef} onClose={() => setOpen(false)} role="menu" label={label} className="pl-menu" portal>
          {options.map((o) => <PlanRadioItem key={String(o.value)} checked={o.value === current} onClick={pick(() => onPick(o.value))}>{o.label}</PlanRadioItem>)}
        </Dropdown>
      )}
    </span>
  );
}

/** Пункт-выбор меню (menuitemradio): галочка у отмеченного; `className` — свой вид (pl-menu-phone — только на телефоне). */
export function PlanRadioItem({ checked, onClick, className = '', children }: { checked: boolean; onClick: () => void; className?: string; children: ReactNode }) {
  return (
    <button type="button" role="menuitemradio" aria-checked={checked} className={`ds-menu-item pl-menu-item${checked ? ' is-current' : ''}${className}`} onClick={onClick}>
      <span className="pl-menu-mark" aria-hidden>{checked ? '✓' : ''}</span>{children}
    </button>
  );
}
