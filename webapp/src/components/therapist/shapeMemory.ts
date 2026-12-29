// Память формы экранов кабинета: сколько плиток и строк какой высоты было на экране в прошлый раз. Силуэт рисует
// их же, поэтому пустой экран загружается пустым, а полный — полным. Имён и текстов здесь нет; ключ — адрес экрана.
import { readLocal, writeLocal } from '../../../../shared/src/utils/safeLocalStorage';

const KEY = 'cabinet_shapes';
const SCREENS = 60; // адресов в памяти: старые вытесняются
const ROWS = 12; // дальше первого экрана силуэт не нужен

const PARTS = {
  empty: '.tk-empty:not(.tk-empty--block)', emptyTitle: '.tk-empty > h2', emptyText: '.tk-empty > p',
  who: '.tk-ov .ov-who', tile: '.ov-seq > li',
  claim: '.tc-claim', client: '.tc-page .tc-tile',
  meet: '.tt-sess > button', group1: '.tt-page .sg-group:first-child .tc-tile', group2: '.tt-page .sg-group:nth-child(2) .tc-tile',
  done: '.tsd-done-item', past: '.tsd-split > .tcp-blank-col > section:last-child .tcp-rows > div',
  task: '.tk-tab--tasks .tcp-blank-col:first-child .tcp-row--acts', note: '.tn-note', card: '.ty-card',
} as const;
export type ShapePart = keyof typeof PARTS;
interface Shape { w: number; p: Partial<Record<ShapePart, number[]>> }

/** Номера 0…n−1 — плашки силуэта, число которых не зависит от данных. */
export const times = (n: number) => Array.from({ length: n }, (_, i) => i);

const pathKey = () => window.location.pathname.replace(/\/$/, '');

function readAll(): Record<string, Shape> {
  try {
    const all: unknown = JSON.parse(readLocal(KEY) ?? '{}');
    return all && typeof all === 'object' ? (all as Record<string, Shape>) : {};
  } catch { return {}; } // испорченная запись — первая загрузка заново
}

/** Высоты блоков прошлого раза; ширина окна другая — только число (`undefined`); экран ещё не открывали — `usual` штук. */
export function shapeRows(part: ShapePart, usual: number): (number | undefined)[] {
  const s = readAll()[pathKey()];
  if (!s?.p) return Array.from({ length: usual }, () => undefined);
  const rows = Array.isArray(s.p[part]) ? s.p[part] : [];
  return s.w === window.innerWidth ? rows : rows.map(() => undefined);
}

/** В прошлый раз на экране был пустой раздел. */
export const wasEmpty = (): boolean => shapeRows('empty', 0).length > 0;

function save(root: HTMLElement) {
  // Сбой загрузки — не форма экрана; без высоты экран скрыт.
  if (!root.offsetHeight || root.querySelector('.skel, [role="alert"], .pa-outcome')) return;
  const p: Shape['p'] = {};
  for (const [part, selector] of Object.entries(PARTS)) {
    const rows = [...root.querySelectorAll(selector)].slice(0, ROWS)
      .map((el) => Math.round(el.getBoundingClientRect().height)).filter((h) => h > 0);
    if (rows.length > 0) p[part as ShapePart] = rows;
  }
  const { [pathKey()]: _old, ...rest } = readAll();
  const kept = Object.entries(rest).slice(1 - SCREENS);
  writeLocal(KEY, JSON.stringify(Object.fromEntries([...kept, [pathKey(), { w: window.innerWidth, p }]])));
}

/** `ref` готового экрана: форма запоминается, когда содержимое улеглось. */
export function rememberShape(root: HTMLElement | null) {
  if (!root) return;
  let timer: ReturnType<typeof setTimeout>;
  const later = () => { clearTimeout(timer); timer = setTimeout(() => save(root), 400); };
  const changes = new MutationObserver(later);
  changes.observe(root, { childList: true, subtree: true });
  later();
  return () => { changes.disconnect(); clearTimeout(timer); };
}
