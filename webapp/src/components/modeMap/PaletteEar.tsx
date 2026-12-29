import { MMIcon } from '../modeMapIcons';

/**
 * «Ушко» палитры: раскрытая — знаковая кнопка в строке поиска, свёрнутая — узкая полоса во всю высоту холста.
 * Свернуть палитру — отдать её 240px холсту; на узком окне она свёрнута с открытия (paletteOpen.ts).
 */
export function PaletteEar({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const label = open ? 'Скрыть панель режимов' : 'Показать панель режимов';
  return (
    <button type="button" onClick={onToggle} title={label} aria-label={label} className={open ? 'ds-btn ds-btn--icon mm2-ear' : 'mm2-ear is-closed'}>
      <MMIcon name="caret" size={13} />
    </button>
  );
}
