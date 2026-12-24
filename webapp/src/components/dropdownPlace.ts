export interface AnchorBox { left: number; top: number; bottom: number; right?: number }
export interface MenuSize { width: number; height: number }

const MARGIN = 8;
const GAP = 4;

/** Место меню у якоря: под ним, прижато к краям экрана; не влезает вниз — над якорем, не влезает и туда — к нижнему краю.
 *  origin — центр якоря в координатах меню (не дальше его краёв): из этой точки оно растёт. */
export function placeMenu(anchor: AnchorBox, menu: MenuSize, viewport: MenuSize): { left: number; top: number; origin: string } {
  const left = Math.max(MARGIN, Math.min(anchor.left, viewport.width - MARGIN - menu.width));
  const below = anchor.bottom + GAP;
  const above = anchor.top - GAP - menu.height;
  const top = below + menu.height <= viewport.height - MARGIN ? below
    : above >= MARGIN ? above : Math.max(MARGIN, viewport.height - MARGIN - menu.height);
  const within = (v: number, max: number) => Math.round(Math.max(0, Math.min(v, max)));
  const x = within((anchor.left + (anchor.right ?? anchor.left)) / 2 - left, menu.width);
  const y = within((anchor.top + anchor.bottom) / 2 - top, menu.height);
  return { left, top, origin: `${x}px ${y}px` };
}
