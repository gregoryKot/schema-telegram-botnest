// Снимок экрана для силуэта: где стояли плитки, строки текста, знаки и кнопки — от левого верхнего угла блока.
// Содержимого нет: текст остаётся, только если он подпись интерфейса (shapeLabels.ts).
import { isLabel } from './shapeLabels';

/** Без `c` и `t` — серая полоса; `c` — заливка плитки или цвет подписи `t` (имя токена), `o` — обводка, `s` — тень. */
export interface Bar { x: number; y: number; w: number; h: number; r?: number; c?: string; o?: 1; s?: 1; t?: string; f?: Font }
/** Вес, кегль, трекинг, шрифт заголовков. */
export type Font = [weight: string, size: string, spacing: string, serif: boolean];
type Box = { left: number; top: number; right: number; bottom: number };

const SMALL = 60; // кружок знака или инициал в плитке — одним блоком
const MAX = 220;
const CLEAR = /^(transparent|rgba\(.*, 0\)|)$/;
const FILLS = ['--field-bg', '--surface', '--accent', '--text', '--accent-soft', '--paper-sunk'];
const INKS = ['--text', '--text-sub', '--accent', '--surface', '--text-muted'];
const SKIP = '.react-flow__renderer, .react-flow__background, [role="dialog"], [role="menu"]';

/** Цвет из getComputedStyle → имя токена. */
function tokens(): (color: string, names: string[]) => string | undefined {
  const probe = document.body.appendChild(document.createElement('i'));
  const colors = new Map([...new Set([...FILLS, ...INKS])].map((name) => {
    probe.style.color = `var(${name})`;
    return [name, getComputedStyle(probe).color] as const;
  }));
  probe.remove();
  return (color, names) => names.find((name) => colors.get(name) === color);
}

const clip = (a: Box, b: Box): Box => ({ left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) });

function linesOf(node: ChildNode): Box[] {
  const range = document.createRange();
  range.selectNodeContents(node);
  const lines: Box[] = [];
  for (const { left, top, right, bottom } of range.getClientRects?.() ?? []) {
    const line = lines.find((l) => Math.abs(l.top - top) < 4);
    if (line) Object.assign(line, { left: Math.min(line.left, left), right: Math.max(line.right, right) });
    else lines.push({ left, top, right, bottom });
  }
  return lines;
}

const fontOf = (s: CSSStyleDeclaration): Font => [s.fontWeight, s.fontSize, s.letterSpacing, s.fontFamily.includes('Geologica')];

export function barsOf(root: Element): Bar[] {
  const token = tokens();
  const from = root.getBoundingClientRect();
  const out: Bar[] = [];
  const add = (at: Box, view: Box, more: Partial<Bar> = {}) => {
    const b = clip(at, view);
    if (b.right - b.left < 3 || b.bottom - b.top < 1 || at.bottom - at.top > (b.bottom - b.top) * 2) return;
    const px = Math.round;
    out.push({ x: px((b.left - from.left) * 2) / 2, y: px((b.top - from.top) * 2) / 2, w: px(b.right - b.left), h: px(b.bottom - b.top), ...more });
  };
  const text = (line: Box, value: string, s: CSSStyleDeclaration, view: Box) => {
    if (isLabel(value)) { add(line, view, { t: value, f: fontOf(s), c: token(s.color, INKS) ?? '--text-sub' }); return; }
    const thin = (line.bottom - line.top) * 0.17; // полоса — две трети высоты строки
    add({ ...line, top: line.top + thin, bottom: line.bottom - thin }, view, { r: 8 });
  };
  const walk = (e: Element, outer: Box, inTile: boolean) => {
    if (e.matches(SKIP)) return;
    const s = getComputedStyle(e);
    if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') return;
    const b = e.getBoundingClientRect();
    const r = Math.round(s.borderTopLeftRadius.endsWith('%') ? b.height / 2 : Math.min(parseFloat(s.borderTopLeftRadius) || 0, b.height / 2));
    const edge = (side: 'Top' | 'Left' | 'Bottom') => (parseFloat(s[`border${side}Width`]) || 0) > 0 && !CLEAR.test(s[`border${side}Color`]);
    const outlined = edge('Top') && edge('Left');
    const fill = CLEAR.test(s.backgroundColor) ? undefined : token(s.backgroundColor, FILLS) ?? 'other';
    const lifted = s.boxShadow !== '' && s.boxShadow !== 'none' && b.height > 40;
    const plain = !fill || (fill === '--surface' && !inTile && !lifted); // цвет страницы — не плитка
    if (['svg', 'IMG', 'CANVAS'].includes(e.tagName)) { add(b, outer, { r: r || 8 }); return; }
    if (e !== root && b.height > 2 && (!plain || outlined)) {
      if (fill === 'other' && b.height <= SMALL && b.width <= SMALL) { add(b, outer, { r }); return; }
      add(b, outer, { r, c: plain ? 'transparent' : fill === 'other' ? '--field-bg' : fill, ...(outlined ? { o: 1 } : {}), ...(lifted ? { s: 1 } : {}) });
    } else if (edge('Top')) add({ ...line(b), bottom: b.top + 1 }, outer, { c: '--line' });
    if (!outlined && edge('Bottom')) add({ ...line(b), top: b.bottom - 1 }, outer, { c: '--line' });
    const view = s.overflowX && s.overflowX !== 'visible' ? clip(outer, b) : outer;
    if (e instanceof HTMLInputElement || e instanceof HTMLTextAreaElement) {
      const size = parseFloat(s.fontSize) * 1.3;
      const left = b.left + parseFloat(s.paddingLeft);
      const top = e instanceof HTMLTextAreaElement ? b.top + parseFloat(s.paddingTop) + size * 0.1 : b.top + (b.height - size) / 2;
      if (!e.value && e.placeholder) text({ left, top, right: b.right, bottom: top + size }, e.placeholder, s, view);
      return;
    }
    for (const n of e.childNodes) if (n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) linesOf(n).forEach((l) => text(l, n.textContent!.trim(), s, view));
    [...e.children].forEach((child) => walk(child, view, inTile || !plain));
  };
  walk(root, { left: from.left, top: from.top, right: from.right, bottom: Math.max(from.bottom, from.top + root.scrollHeight) }, false);
  return out.slice(0, MAX);
}

const line = ({ left, top, right, bottom }: DOMRect): Box => ({ left, top, right, bottom });
