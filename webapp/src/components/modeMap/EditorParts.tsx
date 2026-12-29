import '../../styles/sheet-modemap.css';
import { MMIcon } from '../modeMapIcons';
import { colorPresetLabel } from './editorStyles';

// Общие кирпичи панелей редактора узла и связи: шапка, сегмент-переключатель
// и ряд цветовых кружков. Раньше каждая панель повторяла их инлайном.

export function EditorHead({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="mm2-panel-head">
      <div className="mm2-panel-title">{title}</div>
      <button onClick={onClose} title="Закрыть" aria-label="Закрыть" className="ds-btn ds-btn--icon mm2-x"><MMIcon name="close" size={15} /></button>
    </div>
  );
}

export interface SegItem {
  key: string;
  label: string;
  active: boolean;
  onPick: () => void;
  /** Подпись для title/aria-label, если она нужна кнопке. */
  hint?: string;
  /** Иконка над подписью (толщина, стиль линии). */
  lead?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function SegRow({ items }: { items: SegItem[] }) {
  return (
    <div className="mm2-chips mm2-eq" role="group">
      {items.map(it => (
        <button key={it.key} type="button" onClick={it.onPick} style={it.style} title={it.hint} aria-label={it.hint} aria-pressed={it.active}
          className={`ds-chip ds-chip--toggle mm2-chip${it.lead ? ' is-icon' : ''}${it.active ? ' is-on' : ''}${it.className ? ` ${it.className}` : ''}`}>
          {it.lead}{it.label}
        </button>
      ))}
    </div>
  );
}

export function Swatches({ colors, current, onPick, onReset, resetLabel }: {
  colors: string[]; current?: string; onPick: (c: string) => void; onReset: () => void; resetLabel: string;
}) {
  return (
    <div className="mm2-swatches">
      {colors.map(c => (
        <button key={c} aria-pressed={current === c} onClick={() => onPick(c)} aria-label={colorPresetLabel(c)} title={colorPresetLabel(c)}
          className={`mm2-swatch${current === c ? ' is-active' : ''}`} style={{ background: c }} />
      ))}
      <button onClick={onReset} title={resetLabel} aria-label={resetLabel} className="ds-btn ds-btn--icon mm2-reset"><MMIcon name="close" size={14} /></button>
    </div>
  );
}
