import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { columnRight, layerAbove, placeMenu } from './dropdownPlace';
import { lastInputWasKeyboard } from '../hooks/useQuietFocus';

// Выпадающее меню у кнопки: fixed от якоря, прижато к экрану и колонке; закрывается кликом по
// подложке и Escape. Одно на тулбар карты и «⋯ Ещё» концептуализации. Фокус — на первый
// пункт, Escape возвращает его якорю; role="menu" — ещё и стрелки по пунктам. Открытое
// мышью или касанием растёт от якоря (.ds-menu--in), с клавиатуры появляется сразу.
// portal — меню и подложка в body: якорь в своём контексте наложения (тулбар холста в
// .react-flow) иначе оставляет меню ПОД соседями холста — статусом, «ушком» палитры.
export function Dropdown({ children, onClose, anchorRef, role, label, className, width = 220, portal = false, align }: {
  children: ReactNode;
  onClose: () => void;
  anchorRef: RefObject<HTMLElement | null>;
  role?: 'menu';
  label?: string;
  className?: string;
  width?: number; portal?: boolean; align?: 'end'; // ширина для прижатия к краю экрана; end — правый край по краю «⋯»
}) {
  const [pos, setPos] = useState<ReturnType<typeof placeMenu> | null>(null);
  const [layer, setLayer] = useState<number | undefined>();
  const [byKeyboard] = useState(lastInputWasKeyboard);
  const dropRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    if (!anchor) return;
    const r = anchor.getBoundingClientRect();
    if (portal) setLayer(layerAbove(anchor));
    // Размер — живой, после раскладки: меню с шириной по содержимому; в jsdom замер нулевой — берём width.
    const m = dropRef.current?.getBoundingClientRect();
    setPos(placeMenu(r, { width: m?.width || Math.min(width, window.innerWidth - 16), height: m?.height ?? 0 }, { width: window.innerWidth, height: window.innerHeight }, align, columnRight(anchor)));
  }, [anchorRef, width, align, portal]);
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Escape берёт меню: холст (useMapKeys) и лист под ним его пропускают
      e.preventDefault();
      onClose();
      anchorRef.current?.querySelector<HTMLElement>('button')?.focus();
    };
    window.addEventListener('keydown', onKey, true); // capture — раньше слушателей холста при любом порядке подписки
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose, anchorRef]);
  useEffect(() => {
    if (pos) items(dropRef.current)[0]?.focus();
  }, [pos]);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (role !== 'menu' || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault();
    const list = items(dropRef.current);
    if (list.length === 0) return;
    const i = list.indexOf(document.activeElement as HTMLButtonElement);
    const step = e.key === 'ArrowDown' ? 1 : -1;
    list[(i + step + list.length) % list.length].focus();
  };
  const menu = (
    <>
      <div data-backdrop role="button" tabIndex={0} aria-label="Закрыть" onClick={onClose}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClose(); } }}
        className="ds-backdrop" style={{ zIndex: layer ?? 39 }} />
      <div ref={dropRef} role={role} aria-label={label} onKeyDown={onKeyDown}
        className={`ds-menu${pos && !byKeyboard ? ' ds-menu--in' : ''}${className ? ` ${className}` : ''}`}
        style={pos ? { top: pos.top, left: pos.left, transformOrigin: pos.origin, zIndex: layer } : { top: 0, left: 0, visibility: 'hidden' }}>
        {children}
      </div>
    </>
  );
  return portal ? createPortal(menu, document.body) : menu;
}

const items = (el: HTMLElement | null) =>
  Array.from(el?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);
