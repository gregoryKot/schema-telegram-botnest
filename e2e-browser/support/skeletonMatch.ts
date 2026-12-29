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

/** Экран ещё ждёт: силуэт прошлого раза или серые полосы. */
export const waiting = (page: Page, root: string) =>
  page.locator(`:is(${root}):is(.sks-ghost, :has(.skel, .sks-ghost))`);

/** Первый вход целиком: экран открылся, и память формы его запомнила. */
export async function visit(
  page: Page,
  screen: {
    path: string;
    root: string;
    enter?: (page: Page) => Promise<void>;
  },
) {
  await page.goto(screen.path);
  if (screen.enter) await screen.enter(page);
  await page.locator(screen.root).first().waitFor();
  await page.waitForFunction(
    (sel) => !document.querySelector(`:is(${sel}):is(.sks-ghost, :has(.skel))`),
    screen.root,
  );
  await page.waitForFunction(
    (path) =>
      path in JSON.parse(localStorage.getItem('cabinet_shapes') ?? '{}'),
    // «Полная» открыта поверх вкладки и помнит свою форму отдельно.
    screen.path + (screen.enter ? '#full' : ''),
  );
}

/** Рисунок пустого раздела: заливки нет, место сверяется по рамке. */
const BARE = '.tk-empty-art';

/** Следит с первого кадра: разные раскладки содержимого по порядку и сумма сдвигов. */
export async function watch(page: Page, root: string) {
  await page.addInitScript(
    ([sel, bare]) => {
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
          if (
            s.display !== 'contents' &&
            !e.checkVisibility({ visibilityProperty: true })
          )
            return;
          const filled = !/^(transparent|rgba\(.*, 0\))$/.test(
            s.backgroundColor,
          );
          // Крупный блок считается целиком: что внутри плитки, силуэт повторять не обязан.
          // Ниже окна не видно: силуэт рисует первый экран.
          if (b.top >= innerHeight) return;
          const big = b.height > 40 && b.width > 40 && filled;
          if (e.matches(bare) || big) {
            const px = Math.round;
            const block: Block = {
              x: px(b.x),
              y: px(b.y - top),
              w: px(b.width),
              h: px(b.height),
              // Скругление больше половины высоты рисуется половиной; у рисунка его нет, у плашки на его месте — 8.
              r: e.matches(bare)
                ? 8
                : px(Math.min(parseFloat(s.borderTopLeftRadius), b.height / 2)),
            };
            // Силуэт кладёт кнопки плитки рядом с ней, а не внутрь.
            const inside = blocks.some(
              (o) =>
                block.x >= o.x - 1 &&
                block.y >= o.y - 1 &&
                block.x + block.w <= o.x + o.w + 1 &&
                block.y + block.h <= o.y + o.h + 1,
            );
            if (!inside) blocks.push(block);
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
    },
    [root, BARE] as const,
  );
  type State = { seen: Shot[]; shift: number };
  return () =>
    page.evaluate(
      () => (window as unknown as { __skeletonMatch: State }).__skeletonMatch,
    );
}

/** Пары «блок силуэта — блок экрана»: кто остался на месте, кто исчез, кто дописался. */
export function pairs(skeleton: Block[], ready: Block[]) {
  const free = [...ready];
  const gone = skeleton.filter((s) => {
    const i = free.findIndex(
      (b) =>
        Math.abs(b.x - s.x) <= MOVE &&
        Math.abs(b.y - s.y) <= MOVE &&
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

export interface Mark {
  x: number;
  /** Середина строки. */
  y: number;
  text: string;
}
const NEAR = 4;

/** Строки текста в окне: у силуэта — полосы и подписи, у экрана — сам текст. */
export const marks = (page: Page, root: string): Promise<Mark[]> =>
  page
    .locator(root)
    .first()
    .evaluate((el) => {
      const out: Mark[] = [];
      // Строка за обрезом (line-clamp, прокрутка) не видна.
      const hidden = (from: Element, y: number) => {
        for (let e: Element | null = from; e && e !== el; e = e.parentElement) {
          const b = e.getBoundingClientRect();
          const cut = getComputedStyle(e).overflowY !== 'visible';
          if (cut && (y < b.top || y > b.bottom)) return true;
        }
        return false;
      };
      const add = (b: DOMRect, text: string) => {
        if (
          b.width < 2 ||
          b.top < 0 ||
          b.bottom > innerHeight ||
          b.x > innerWidth
        )
          return;
        out.push({
          x: Math.round(b.x),
          y: Math.round(b.y + b.height / 2),
          text,
        });
      };
      const walk = (e: Element) => {
        const s = getComputedStyle(e);
        if (
          s.display !== 'contents' &&
          !e.checkVisibility({
            visibilityProperty: true,
            opacityProperty: true,
          })
        )
          return;
        // Узлы карты — содержимое холста: силуэт их не обещает.
        if (e.matches('.react-flow__renderer')) return;
        if (e.classList.contains('skel')) add(e.getBoundingClientRect(), '');
        for (const n of e.childNodes) {
          if (n.nodeType !== 3 || !n.textContent?.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(n);
          let last = NaN;
          for (const b of range.getClientRects()) {
            if (Math.abs(b.top - last) < 4) continue;
            last = b.top;
            // Обрезанное до точки (visually-hidden, номер под точкой) глазом не видно.
            if (e.clientWidth && e.clientWidth < 7) continue;
            if (hidden(e, b.top + b.height / 2)) continue;
            add(b, n.textContent.trim().slice(0, 40));
          }
        }
        [...e.children].forEach(walk);
      };
      walk(el);
      return out;
    });

/** Строки экрана, которых не было на этом месте в силуэте. */
export const unmarked = (skeleton: Mark[], ready: Mark[]) =>
  ready.filter(
    (r) =>
      !skeleton.some(
        (s) => Math.abs(s.x - r.x) <= NEAR && Math.abs(s.y - r.y) <= NEAR,
      ),
  );
