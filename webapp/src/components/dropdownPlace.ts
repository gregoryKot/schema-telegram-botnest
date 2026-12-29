export interface AnchorBox { left: number; top: number; bottom: number; right?: number }
export interface MenuSize { width: number; height: number }

export const MENU_MARGIN = 8; // поле от краёв экрана; CSS .pl-menu вычитает из высоты два
const GAP = 4;

/** Место меню у якоря: под ним (align end — правым краем по кнопке), прижато к краям экрана; не влезает вниз — над якорем, не влезает и туда — к нижнему краю.
 *  right — правый край колонки (columnRight): меню не выходит и за него.
 *  origin — центр якоря в координатах меню (не дальше его краёв): из этой точки оно растёт. */
export function placeMenu(anchor: AnchorBox, menu: MenuSize, viewport: MenuSize, align: 'start' | 'end' = 'start', right = viewport.width - MENU_MARGIN): { left: number; top: number; origin: string } {
  const left = Math.max(MENU_MARGIN, Math.min(align === 'end' && anchor.right !== undefined ? anchor.right - menu.width : anchor.left, Math.min(right, viewport.width - MENU_MARGIN) - menu.width));
  const below = anchor.bottom + GAP;
  const above = anchor.top - GAP - menu.height;
  const top = below + menu.height <= viewport.height - MENU_MARGIN ? below
    : above >= MENU_MARGIN ? above : Math.max(MENU_MARGIN, viewport.height - MENU_MARGIN - menu.height);
  const within = (v: number, max: number) => Math.round(Math.max(0, Math.min(v, max)));
  const x = within((anchor.left + (anchor.right ?? anchor.left)) / 2 - left, menu.width);
  const y = within((anchor.top + anchor.bottom) / 2 - top, menu.height);
  return { left, top, origin: `${x}px ${y}px` };
}

/** Правый край содержимого колонки кабинета (.tk-col), в которой стоит якорь; вне колонки — undefined. */
export function columnRight(anchor: Element): number | undefined {
  const col = anchor.closest('.tk-col');
  return col ? col.getBoundingClientRect().right - (parseFloat(getComputedStyle(col).paddingRight) || 0) : undefined;
}

/** Слой для меню в body: якорь стоит в листе (fixed + z-index) — меню встаёт над листом. Нет листа — undefined, слой из стилей. */
export function layerAbove(anchor: Element): number | undefined {
  let top = 0;
  for (let el: Element | null = anchor; el; el = el.parentElement) {
    const s = getComputedStyle(el);
    if (s.position === 'fixed') top = Math.max(top, Number(s.zIndex) || 0);
  }
  return top > 39 ? top + 1 : undefined;
}
