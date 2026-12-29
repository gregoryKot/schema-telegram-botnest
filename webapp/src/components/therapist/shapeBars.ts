// Снимок экрана для силуэта: где стояли плитки, строки текста, знаки и кнопки — от левого верхнего угла блока.
// Содержимого нет: текст остаётся, только если он подпись интерфейса (shapeLabels.ts).
import { isLabel } from './shapeLabels';

/** Без `c` и `t` — серая полоса; `c` — заливка плитки или цвет подписи `t` (имя токена), `o` — обводка, `s` — тень, `l` — высота строки, если подпись переносится. */
export interface Bar { x: number; y: number; w: number; h: number; r?: number; c?: string; o?: 1; s?: 1; t?: string; f?: Font; l?: number }
/** Вес, кегль, трекинг, шрифт заголовков. */
export type Font = [weight: string, size: string, spacing: string, serif: boolean];
type Box = { left: number; top: number; right: number; bottom: number };

const SMALL = 60; // кружок знака или инициал в плитке — одним блоком
const MAX = 400;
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

/** Подпись по строкам: где браузер её перенёс, там перенесёт и силуэт. */
function pieces(node: ChildNode, lines: Box[]): string[] {
  const value = node.textContent ?? '';
  if (lines.length < 2) return [value.trim()];
  const range = document.createRange();
  const out = lines.map(() => '');
  for (let i = 0, at = 0; i < value.length; i++) {
    range.setStart(node, i);
    range.setEnd(node, i + 1);
    const top = range.getBoundingClientRect().top;
    const found = lines.findIndex((l) => Math.abs(l.top - top) < 4);
    if (found >= 0 && value[i].trim()) at = found;
    out[at] += value[i];
  }
  return out.map((t) => t.trim());
}

const fontOf = (s: CSSStyleDeclaration): Font => [s.fontWeight, s.fontSize, s.letterSpacing, s.fontFamily.includes('Geologica')];

export function barsOf(root: Element): Bar[] {
  const token = tokens();
  const from = root.getBoundingClientRect();
  const out: Bar[] = [];
  const add = (at: Box, view: Box, more: Partial<Bar> = {}) => {
    const seen = clip(at, view);
    if (seen.right - seen.left < 1 || seen.bottom - seen.top < 1) return;
    const tile = more.c && !more.t;
    if (!tile && at.bottom - at.top > (seen.bottom - seen.top) * 2) return; // строка за обрезом
    const b = tile ? { ...seen, bottom: at.bottom } : seen;
    const px = Math.round;
    out.push({ x: px((b.left - from.left) * 2) / 2, y: px((b.top - from.top) * 2) / 2, w: px(b.right - b.left), h: px(b.bottom - b.top), ...more });
  };
  const text = (line: Box, value: string | false, s: CSSStyleDeclaration, view: Box, more?: Partial<Bar>) => {
    if (value) { add(line, view, { t: value, f: fontOf(s), c: token(s.color, INKS) ?? '--text-sub', ...more }); return; }
    const height = line.bottom - line.top;
    const thin = (height - Math.min(height * 0.66, 32)) / 2; // полоса — две трети высоты строки
    add({ ...line, top: line.top + thin, bottom: line.bottom - thin }, view, { r: 8 });
  };
  const walk = (e: Element, outer: Box, inTile: boolean) => {
    if (e.matches(SKIP) || (e.parentElement?.matches('details:not([open])') && e.tagName !== 'SUMMARY')) return; // закрытый раздел не виден
    const s = getComputedStyle(e);
    if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') return;
    const b = e.getBoundingClientRect();
    const r = Math.round(s.borderTopLeftRadius.endsWith('%') ? b.height / 2 : Math.min(parseFloat(s.borderTopLeftRadius) || 0, b.height / 2));
    const edge = (side: 'Top' | 'Left' | 'Bottom' | 'Right') => (parseFloat(s[`border${side}Width`]) || 0) > 0 && !CLEAR.test(s[`border${side}Color`]);
    const outlined = edge('Top') && edge('Left');
    const fill = CLEAR.test(s.backgroundColor) ? undefined : token(s.backgroundColor, FILLS) ?? 'other';
    const lifted = s.boxShadow !== '' && s.boxShadow !== 'none' && b.height > 40;
    const plain = !fill || (fill === '--surface' && !inTile && !lifted && s.position !== 'sticky'); // цвет страницы — не плитка
    if (['svg', 'IMG', 'CANVAS'].includes(e.tagName)) { add(b, outer, { r: r || 8 }); return; }
    if (e !== root && b.height > 2 && (!plain || outlined)) {
      if (fill === 'other' && b.height <= SMALL && b.width <= SMALL) { add(b, outer, { r }); return; }
      add(b, outer, { r, c: plain ? 'transparent' : fill === 'other' ? '--field-bg' : fill, ...(outlined ? { o: 1 } : {}), ...(lifted ? { s: 1 } : {}) });
    } else if (edge('Top')) add({ ...line(b), bottom: b.top + 1 }, outer, { c: '--line' });
    if (!outlined && edge('Right')) add({ ...line(b), left: b.right - 1 }, outer, { c: '--line' });
    if (!outlined && edge('Bottom')) add({ ...line(b), top: b.bottom - 1 }, outer, { c: '--line' });
    const view = e !== root && s.overflowX && s.overflowX !== 'visible' ? clip(outer, /auto|scroll/.test(s.overflowY) ? { ...line(b), bottom: Infinity } : b) : outer;
    if (e instanceof HTMLInputElement || e instanceof HTMLTextAreaElement) {
      const area = e instanceof HTMLTextAreaElement;
      const l = parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.3;
      const top = area ? b.top + parseFloat(s.paddingTop) : b.top + (b.height - l) / 2;
      const at = { left: b.left + parseFloat(s.paddingLeft), top, right: b.right - parseFloat(s.paddingRight), bottom: area ? b.bottom : top + l };
      if (!e.value && isLabel(e.placeholder)) text(at, e.placeholder, s, view, { l, c: '--text-muted' });
      return;
    }
    for (const n of e.childNodes) if (n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) {
      const lines = linesOf(n);
      const labels = isLabel(n.textContent.trim()) ? pieces(n, lines) : [];
      lines.forEach((l, i) => text(l, labels[i] ?? false, s, view));
    }
    [...e.children].forEach((child) => walk(child, view, inTile || !plain));
  };
  walk(root, { ...line(from), bottom: Infinity }, false);
  return out.slice(0, MAX);
}

const line = ({ left, top, right, bottom }: DOMRect): Box => ({ left, top, right, bottom });
