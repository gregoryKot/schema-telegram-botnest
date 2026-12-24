import { MMIcon } from '../modeMapIcons';
import { useTbTip } from './useTbTip';

// Контролы тулбара карты режимов: кнопка с тултипом и разделитель. Вынесено из
// ModeMapCanvas.tsx (правило №10). Выпадающее меню — общий components/Dropdown.
export function TbBtn({ children, label, onClick, disabled, active, menu, caret, btnRef }: {
  children: React.ReactNode; label: string; onClick: () => void; disabled?: boolean; active?: boolean; /** Кнопка открывает меню: `active` — «раскрыто», а не «нажато». */ menu?: boolean; caret?: boolean; btnRef?: React.Ref<HTMLButtonElement>;
}) {
  const tip = useTbTip();
  return (
    <div className="mm2-tb">
      <button ref={btnRef} onClick={onClick} disabled={disabled} aria-label={label} aria-pressed={menu ? undefined : active} aria-expanded={menu ? active : undefined}
        className={`ds-btn ds-btn--icon mm2-tb-btn${active ? ' is-active' : ''}`}
        {...tip.handlers}>
        {children}{caret && <MMIcon name="caret" size={11} className="mm2-tb-caret" />}
      </button>
      {tip.shown && !disabled && <div className="mm2-tip">{label}</div>}
    </div>
  );
}
export function TbSep() {
  return <div className="mm2-tb-sep" />;
}
