// Память формы экранов кабинета: где в прошлый раз стояли плитки и строки (shapeBars.ts). Силуэт рисует их же
// (Ghost.tsx). Имён и записей клиента здесь нет — только прямоугольники и подписи интерфейса; ключ — адрес экрана.
import { readLocal, writeLocal } from '../../../../shared/src/utils/safeLocalStorage';
import { barsOf, type Bar } from './shapeBars';

const KEY = 'cabinet_shapes';
const SCREENS = 60; // адресов в памяти: старые вытесняются

/** Блоки экрана, которые силуэт ставит отдельно; `null` — весь экран. */
const PARTS = {
  page: null, head: '.tk-head-bar', hello: '.tt-head h1', sessions: '.tt-head .pp-hero-text', today: '.tt-head + *',
  mapTop: '.mm2-top', map: '.mm2-editor',
} as const;
/** `full` — «Полная концептуализация»: открыта поверх вкладки на том же адресе. */
export type ShapePart = keyof typeof PARTS | 'full';
export interface GhostShape { h: number; b: Bar[] }
interface Shape { w: number; h: number; p: Partial<Record<keyof typeof PARTS, GhostShape>> }

const FULL = '#full';
const pathKey = () => window.location.pathname.replace(/\/$/, '');

function readAll(): Record<string, Shape> {
  try {
    const all: unknown = JSON.parse(readLocal(KEY) ?? '{}');
    return all && typeof all === 'object' ? (all as Record<string, Shape>) : {};
  } catch { return {}; } // испорченная запись — первая загрузка заново
}

/** Блок прошлого раза; экран не открывали или окно другой ширины — нет. Карта тянется по высоте окна: другая высота — тоже нет. */
export function shapeOf(part: ShapePart): GhostShape | undefined {
  const s = readAll()[pathKey() + (part === 'full' ? FULL : '')];
  if (!s || s.w !== window.innerWidth || (part === 'map' && s.h !== window.innerHeight)) return undefined;
  const shape = s.p?.[part === 'full' ? 'page' : part];
  return Array.isArray(shape?.b) ? shape : undefined;
}

function put(key: string, shape: Shape) {
  const { [key]: _old, ...rest } = readAll();
  writeLocal(KEY, JSON.stringify(Object.fromEntries([...Object.entries(rest).slice(1 - SCREENS), [key, shape]])));
}

const opened = (root: HTMLElement) => root.querySelectorAll('[aria-expanded="true"]').length;

function save(root: HTMLElement, layer: string): boolean {
  // Сбой загрузки — не форма экрана; без высоты экран скрыт.
  if (!root.offsetHeight || root.querySelector('.skel, [role="alert"], .pa-outcome')) return false;
  const card = root.closest('.therapist-scroll--client') ?? root;
  const p: Shape['p'] = {};
  for (const [part, selector] of Object.entries(PARTS)) {
    const el = selector ? card.querySelector(selector) : root;
    if (!el || (part === 'page' && root.querySelector('.tt-head, .mm2-editor'))) continue;
    const limit = window.innerHeight * 1.2; // дальше первого экрана силуэт не нужен
    const h = Math.round(selector ? el.getBoundingClientRect().height : root.scrollHeight);
    if (h > 0) p[part as keyof typeof PARTS] = { h, b: barsOf(el).filter((b) => b.y < limit) };
  }
  put(pathKey() + layer, { w: window.innerWidth, h: window.innerHeight, p });
  return true;
}

/** Стояло ли после названия вкладки число: точка на телефоне, цифры на компьютере. */
export function hadCount(tab: string): boolean {
  const bars = shapeOf('head')?.b ?? [];
  const at = bars.findIndex((b) => b.t === tab);
  const next = at < 0 ? undefined : bars[at + 1];
  return !!next && !next.t && next.w <= 24 && next.y < bars[at].y + bars[at].h;
}

/** Меню: сколько в нём клиентов; ни разу не открывали — 0. */
const MENU = 'menu';
export const rememberMenu = (clients: number) => put(MENU, { w: clients, h: 0, p: {} });
export const menuClients = (): number => readAll()[MENU]?.w ?? 0;

/** Клиента удалили — его адресов в памяти не остаётся. */
export function forgetShapes(ref: string) {
  writeLocal(KEY, JSON.stringify(Object.fromEntries(Object.entries(readAll()).filter(([path]) => !path.split('/').includes(ref)))));
}

/** `ref` готового экрана: форма запоминается, когда содержимое улеглось. Раскрытое и набираемое — не она: в другой раз их нет. */
export const rememberShape = (root: HTMLElement | null) => watch(root, '');
/** То же у «Полной»: запоминается вид, с которым она открылась. */
export const rememberFull = (root: HTMLElement | null) => watch(root, FULL);

function watch(root: HTMLElement | null, layer: '' | typeof FULL) {
  if (!root) return;
  let timer: ReturnType<typeof setTimeout>;
  let usual: number | null = null;
  const settle = () => {
    const busy = usual !== null && (opened(root) > usual || root.scrollTop > 0 || (root.contains(document.activeElement) && document.activeElement?.matches('input, textarea')));
    if (!busy && save(root, layer)) {
      usual ??= opened(root);
      if (layer) changes.disconnect();
    }
  };
  const later = () => { clearTimeout(timer); timer = setTimeout(settle, 400); };
  const changes = new MutationObserver(later);
  changes.observe(root, { childList: true, subtree: true });
  later();
  return () => { changes.disconnect(); clearTimeout(timer); };
}
