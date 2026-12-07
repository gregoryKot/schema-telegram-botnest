// Обход Tab и замер зазора «рамка фокуса → текст» (e2e-browser/focus-gap.spec.ts).
// Рамка — outline элемента или ::after с рамкой (кольцо вкладок .lt-tab, index.css);
// текст — объединение прямоугольников текстовых узлов внутри. Поля ввода без
// кольца (подчёркивание box-shadow) и кнопки-иконки без текста не меряются.
import type { Page } from '@playwright/test';

export const MIN_GAP_PX = 4;

export interface GapHit {
  what: string;
  gap: number;
}

/** Зазор у элемента в фокусе; null — кольца или текста нет. Исполняется в странице. */
function measureFocused(): { what: string; gap: number } | null {
  const el = document.activeElement as HTMLElement | null;
  if (!el || el === document.body) return null;
  const bb = el.getBoundingClientRect();
  if (bb.width === 0 || bb.height === 0) return null;
  const cs = getComputedStyle(el);
  let ring: { l: number; t: number; r: number; b: number } | null = null;
  if (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) {
    const off = parseFloat(cs.outlineOffset) || 0;
    ring = {
      l: bb.left - off,
      t: bb.top - off,
      r: bb.right + off,
      b: bb.bottom + off,
    };
  } else {
    const af = getComputedStyle(el, '::after');
    if (
      af.content !== 'none' &&
      af.position === 'absolute' &&
      parseFloat(af.borderTopWidth) > 0
    ) {
      const w = parseFloat(af.borderTopWidth);
      const px = (v: string) => parseFloat(v) || 0;
      ring = {
        l: bb.left + px(af.left) + w,
        t: bb.top + px(af.top) + w,
        r: bb.right - px(af.right) - w,
        b: bb.bottom - px(af.bottom) - w,
      };
    }
  }
  if (!ring) return null;
  const range = document.createRange();
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const rects: DOMRect[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent?.trim()) continue;
    const parent = n.parentElement;
    if (parent && getComputedStyle(parent).visibility === 'hidden') continue;
    // Строки под краем overflow (line-clamp) не видны: их не меряем.
    const clips: DOMRect[] = [];
    for (let a = parent; a && a !== el.parentElement; a = a.parentElement)
      if (getComputedStyle(a).overflow !== 'visible')
        clips.push(a.getBoundingClientRect());
    range.selectNodeContents(n);
    for (const r of Array.from(range.getClientRects())) {
      if (r.width && r.height && !clips.some((c) => r.top >= c.bottom - 1))
        rects.push(r);
    }
  }
  if (!rects.length) return null;
  // Строка текста по высоте занимает line-box шрифта: вертикальный зазор меряем по нему.
  const gap = Math.min(
    ...rects.flatMap((r) => [
      r.left - ring.l,
      ring.r - r.right,
      r.top - ring.t,
      ring.b - r.bottom,
    ]),
  );
  const label = (el.getAttribute('aria-label') || el.textContent || '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 40);
  const cls =
    typeof el.className === 'string'
      ? el.className.split(' ').filter(Boolean).slice(0, 2).join('.')
      : '';
  return {
    what: `${el.tagName.toLowerCase()}${cls ? '.' + cls : ''} «${label}»`,
    gap: Math.round(gap * 10) / 10,
  };
}

/**
 * Жмёт Tab до `maxSteps` раз (или пока фокус не вернётся к первому элементу)
 * и возвращает элементы, у которых зазор меньше MIN_GAP_PX. Повтор одного и
 * того же элемента считается один раз.
 */
export async function tabWalkGaps(
  page: Page,
  maxSteps = 60,
): Promise<GapHit[]> {
  const hits = new Map<string, number>();
  let first: string | null = null;
  for (let i = 0; i < maxSteps; i += 1) {
    await page.keyboard.press('Tab');
    const m = await page.evaluate(measureFocused);
    const id = await page.evaluate(() => {
      const el = document.activeElement;
      return el
        ? `${el.tagName}#${Array.from(el.parentNode?.children ?? []).indexOf(el)}:${el.textContent?.slice(0, 30)}`
        : '';
    });
    if (first === id) break;
    first ??= id;
    if (m && m.gap < MIN_GAP_PX && !hits.has(m.what)) hits.set(m.what, m.gap);
  }
  return [...hits].map(([what, gap]) => ({ what, gap }));
}
