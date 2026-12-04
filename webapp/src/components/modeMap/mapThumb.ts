import type { ModeMapNode } from '../../api';
import { momentDayLabel } from '../../../../shared/src/utils/momentDate';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import { nodeHue } from './nodePaper';

// Миниатюра карты в списке карт на телефоне: фигуры — плашки на своих местах, ужатые в рамку превью;
// оттенок — тот же, что у бумаги фигуры (nodeHue), null — нейтральная бумага.
export interface ThumbBlock { id: string; left: number; top: number; hue: number | null }
export const THUMB = { w: 96, h: 64, pad: 8, bw: 22, bh: 10, max: 12 } as const;

export function mapThumb(nodes: readonly ModeMapNode[]): ThumbBlock[] {
  const shown = nodes.filter(n => n.type !== 'needs').slice(0, THUMB.max); // круг потребностей — подложка, не фигура
  if (shown.length === 0) return [];
  const xs = shown.map(n => n.position.x);
  const ys = shown.map(n => n.position.y);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const dx = Math.max(...xs) - x0;
  const dy = Math.max(...ys) - y0;
  const at = (v: number, d: number, span: number) => Math.round(THUMB.pad + (d > 0 ? (v / d) * span : span / 2));
  return shown.map(n => ({
    id: n.id,
    left: at(n.position.x - x0, dx, THUMB.w - 2 * THUMB.pad - THUMB.bw),
    top: at(n.position.y - y0, dy, THUMB.h - 2 * THUMB.pad - THUMB.bh),
    hue: nodeHue(n.type, n.data),
  }));
}

/** «сохранено 27 ноя · 6 фигур»: день последней правки у того, кто смотрит, и число фигур на карте. */
export function mapCardMeta(updatedAt: string, count: number): string {
  const day = momentDayLabel(updatedAt).toLowerCase();
  const figures = `${count} ${pluralRu(count, 'фигура', 'фигуры', 'фигур')}`;
  return day ? `сохранено ${day} · ${figures}` : figures;
}
