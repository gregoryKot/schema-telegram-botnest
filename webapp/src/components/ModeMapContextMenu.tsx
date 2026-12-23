import { useEscapeClose } from './modeMap/useEscapeClose';
import { useMenuFocus } from './modeMap/useMenuFocus';
import '../styles/sheet-modemap.css';
export interface MenuItem { label: string; onClick: () => void; danger?: boolean }
interface Props { x: number; y: number; items: MenuItem[]; onClose: () => void }
export function ModeMapContextMenu({ x, y, items, onClose }: Props) {
  useEscapeClose(onClose);
  const { ref, onKeyDown } = useMenuFocus();
  return (
    <>
      <div data-backdrop role="button" tabIndex={-1} aria-label="Закрыть" onClick={onClose}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClose(); } }}
        onContextMenu={e => { e.preventDefault(); onClose(); }}
        className="ds-backdrop mm2-ctx-back" />
      <div ref={ref} onKeyDown={onKeyDown} tabIndex={-1} role="menu" aria-label="Действия" className="ds-menu mm2-ctx" style={{ left: x, top: y }}>
        {items.map((it, i) => (
          <button key={i} role="menuitem" className={`ds-menu-item${it.danger ? ' is-danger' : ''}`}
            onClick={() => { it.onClick(); onClose(); }}>
            {it.label}
          </button>
        ))}
      </div>
    </>
  );
}
