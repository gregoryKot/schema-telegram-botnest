import { useEscapeClose } from './modeMap/useEscapeClose';
import { useMenuFocus } from './modeMap/useMenuFocus';
import '../styles/sheet-modemap.css';
export interface MenuItem { label: string; onClick: () => void; danger?: boolean }
interface Props { x: number; y: number; items: MenuItem[]; onClose: () => void }
export function ModeMapContextMenu({ x, y, items, onClose }: Props) {
  useEscapeClose(onClose);
  const { ref, onKeyDown } = useMenuFocus();
  return (
    // Фон и меню — один fixed-слой: Tab не выходит из него (e2e-browser/focus-gap.spec.ts).
    <div role="presentation" className="ds-backdrop mm2-ctx-back"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      onContextMenu={e => { e.preventDefault(); onClose(); }}>
      <div ref={ref} onKeyDown={onKeyDown} tabIndex={-1} role="menu" aria-label="Действия" className="ds-menu mm2-ctx" style={{ left: x, top: y }}>
        {items.map((it, i) => (
          <button key={i} role="menuitem" className={`ds-menu-item${it.danger ? ' is-danger' : ''}`}
            onClick={() => { it.onClick(); onClose(); }}>
            {it.label}
          </button>
        ))}
      </div>
    </div>
  );
}
