// Замер для skeleton-match.spec.ts: придержать ответы стаба, снять крупные блоки силуэта и готового
// экрана, посчитать виды содержимого и сдвиги. Ответы даёт тот же stubApi — здесь только пауза.
import type { Page } from '@playwright/test';

export interface Block {
  x: number;
  /** От верха содержимого: высота шапки (имя в две строки) до ответа неизвестна. */
  y: number;
  w: number;
  h: number;
  r: number;
}
export interface Shot {
  /** Верх содержимого в окне. */
  top: number;
  blocks: Block[];
}

const MOVE = 8; // x, y, ширина
const TALL = 16; // высота: строк в тексте до ответа не угадать

/** Ступени загрузки: ответ ждёт, пока не откроют его ступень и все до неё. */
export async function holdApi(page: Page, stepOf: (path: string) => number) {
  const opened: (() => void)[] = [];
  const gates = [0, 1, 2].map((i) => new Promise<void>((r) => (opened[i] = r)));
  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    async (route) => {
      await gates[stepOf(new URL(route.request().url()).pathname)];
      await route.fallback();
    },
  );
  return (step: number) => opened[step]();
}

/** Что считать блоком кроме залитых плиток крупнее 40×40. */
export interface Look {
  /** Строки и заголовки без заливки: блок любого размера. */
  also?: string;
  /** Залитая рамка вокруг всего экрана: блоки — внутри неё. */
  into?: string;
}

/** Следит с первого кадра: разные раскладки содержимого по порядку и сумма сдвигов. */
export async function watch(page: Page, root: string, look: Look = {}) {
  await page.addInitScript(({ sel, also, into }) => {
    const seen: Shot[] = [];
    const state = { seen, shift: 0 };
    Object.assign(window, { __skeletonMatch: state });
    const read = (): Shot | null => {
      const el = document.querySelector(sel);
      if (!el || el.getBoundingClientRect().height === 0) return null;
      const top = el.getBoundingClientRect().top;
      const blocks: Block[] = [];
      const walk = (e: Element) => {
        const s = getComputedStyle(e);
        const b = e.getBoundingClientRect();
        // display: contents — без размера, но с детьми; закрытый раздел и visibility: hidden не видны.
        if (s.display !== 'contents' && !e.checkVisibility({ visibilityProperty: true })) return;
        const filled = !/^(transparent|rgba\(.*, 0\))$/.test(s.backgroundColor);
        // Крупный блок считается целиком: что внутри плитки, силуэт повторять не обязан.
        const big = b.height > 40 && b.width > 40 && filled;
        if ((also && e.matches(also)) || (big && !(into && e.matches(into)))) {
          const px = Math.round;
          blocks.push({
            x: px(b.x),
            y: px(b.y - top),
            w: px(b.width),
            h: px(b.height),
            r: px(parseFloat(s.borderTopLeftRadius)),
          });
          return;
        }
        [...e.children].forEach(walk);
      };
      [...el.children].forEach(walk);
      return { top: Math.round(top), blocks };
    };
    let last = '';
    const tick = () => {
      const now = read();
      const key = now ? JSON.stringify(now.blocks) : last;
      if (now && key !== last) {
        last = key;
        seen.push(now);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    new PerformanceObserver((list) => {
      for (const e of list.getEntries())
        state.shift += (e as PerformanceEntry & { value: number }).value;
    }).observe({ type: 'layout-shift', buffered: true });
  }, { sel: root, ...look });
  type State = { seen: Shot[]; shift: number };
  return () =>
    page.evaluate(
      () => (window as unknown as { __skeletonMatch: State }).__skeletonMatch,
    );
}

/** Пары «блок силуэта — блок экрана»: кто остался на месте, кто исчез, кто дописался. */
export function pairs(skeleton: Block[], ready: Block[], dy = 0) {
  const free = [...ready];
  const gone = skeleton.filter((s) => {
    const i = free.findIndex(
      (b) =>
        Math.abs(b.x - s.x) <= MOVE &&
        Math.abs(b.y - dy - s.y) <= MOVE &&
        Math.abs(b.w - s.w) <= MOVE &&
        Math.abs(b.h - s.h) <= TALL &&
        b.r === s.r,
    );
    if (i >= 0) free.splice(i, 1);
    return i < 0;
  });
  return { gone, added: free };
}

/** Дыры в сетке: ряд, который не доходит до правого края. Одна плитка на экране — не дыра. */
export function holes(blocks: Block[]) {
  if (blocks.length < 2) return [];
  const right = (b: Block) => b.x + b.w;
  const edge = Math.max(...blocks.map(right));
  return blocks.filter(
    (b) => right(b) < edge - 2 && !blocks.some((o) => o.y === b.y && o.x > b.x),
  );
}
