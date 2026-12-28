// Открытие записи реестра экранов (webapp/src/screens/screenRegistry.ts) её шагами на стабе.
// Потребители: screen-registry.spec.ts (лист открылся) и focus-gap.spec.ts (фокус в листе).
import type { Page } from '@playwright/test';
import { asTherapist, OFFLINE_CLIENT } from './therapistCabinet';
import {
  SCREENS,
  type OpenStep,
  type ScreenEntry,
} from '../../webapp/src/screens/screenRegistry';
import { SKIP } from './screenRegistrySkip';
import { SCREEN_DATA } from './screenRegistryData';
import type { StubApiHandle } from './stubApi';

/** День прогона реестра: шаги называют счётчики свёрток по месяцу («Трекер: 6 отметок» — 14 дней
 *  стаба, 6 из них в декабре); местный полдень — без перехода суток в любой зоне. */
export const REGISTRY_NOW = new Date(2026, 11, 6, 12);

/** Записи, которые стаб открывает шагами: не рамки, шаги есть, причины в SKIP нет. */
export const OPENABLE = SCREENS.filter(
  (s) => s.kind !== 'frame' && s.steps && !(s.id in SKIP),
);

/** Слои поверх страницы: aria-modal или fixed-слой не меньше четверти окна; mark — пометить
 *  верхний (последний в DOM) атрибутом data-top-layer. Исполняется в странице. */
function layersInPage(mark: boolean): number {
  const area = window.innerWidth * window.innerHeight;
  const layers = [...document.querySelectorAll<HTMLElement>('body *')].filter(
    (el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return false;
      if (el.getAttribute('aria-modal') === 'true') return true;
      return (
        getComputedStyle(el).position === 'fixed' &&
        r.width * r.height >= area / 4
      );
    },
  );
  // Fixed-ребёнок модалки (подсветка тура) — часть её слоя: метим модалку целиком.
  const top = layers.at(-1);
  const modal = top?.closest('[aria-modal="true"]') ?? top;
  if (mark) {
    modal?.setAttribute('data-top-layer', '');
    // Меню-попап стоит сиблингом за своей подложкой (ModeMapContextMenu): он часть слоя.
    for (let n = modal?.nextElementSibling; n; n = n.nextElementSibling)
      if (n.getAttribute('role') === 'menu')
        n.setAttribute('data-top-layer', '');
  }
  return layers.length;
}

export const countLayers = (page: Page): Promise<number> =>
  page.evaluate(layersInPage, false);

/** Помечает верхний слой атрибутом data-top-layer; false — слоя нет. */
export const markTopLayer = async (page: Page): Promise<boolean> =>
  (await page.evaluate(layersInPage, true)) > 0;

async function runStep(page: Page, step: OpenStep): Promise<void> {
  const at = step.indexOf(':');
  const kind = step.slice(0, at);
  const value = step.slice(at + 1);
  if (kind === 'size') {
    const [width, height] = value.split('x').map(Number);
    await page.setViewportSize({ width, height });
    return;
  }
  if (kind === 'key') return page.keyboard.press(value);
  if (kind === 'type') return page.keyboard.type(value);
  if (kind === 'rclick')
    return page.locator(value).first().click({ button: 'right' });
  const target =
    kind === 'btn'
      ? page.getByRole('button', { name: value })
      : kind === 'link'
        ? page.getByRole('link', { name: value })
        : kind === 'tab'
          ? page.getByRole('tab', { name: value })
          : kind === 'tid'
            ? page.getByTestId(value)
            : kind === 'css'
              ? page.locator(value)
              : page.getByText(value);
  await target.first().click();
}

async function setup(page: Page, s: ScreenEntry, api: StubApiHandle) {
  if (s.who === 'therapist' || s.who === 'therapist-new')
    await asTherapist(page, api);
  await SCREEN_DATA[s.id]?.(api, page);
  const seen = s.who !== 'new' && s.who !== 'therapist-new';
  await page.addInitScript((tourSeen) => {
    try {
      localStorage.setItem('why_seen_v1', tourSeen ? '1' : '');
      if (!tourSeen) localStorage.removeItem('therapist_privacy_disclaimer_seen'); // prettier-ignore
    } catch {
      // about:blank до первой навигации: у документа нет хранилища.
    }
  }, seen);
}

/** Переход на route и шаги записи; beforeLast зовётся перед последним шагом. */
export async function openScreen(
  page: Page,
  api: StubApiHandle,
  s: ScreenEntry,
  beforeLast?: () => Promise<void>,
): Promise<void> {
  await setup(page, s, api);
  await page.goto(s.route.replace(':clientId', OFFLINE_CLIENT.urlCode));
  await page.locator('#root > *').first().waitFor();
  await page.waitForLoadState('networkidle');
  // Уже 768px (PHONE_MEDIA, webapp/src/utils/phoneLayout.ts; альбомную ветку не гоняем) — stepsPhone.
  const phone = (page.viewportSize()?.width ?? 1280) < 768;
  const steps = (phone && s.stepsPhone) || s.steps || [];
  for (const step of steps.slice(0, -1)) await runStep(page, step);
  await beforeLast?.();
  for (const step of steps.slice(-1)) await runStep(page, step);
}

/** Локатор знака see («css:…» или «text:…»). */
export function seeLocator(page: Page, see: string) {
  const at = see.indexOf(':');
  const v = see.slice(at + 1);
  return see.slice(0, at) === 'css' ? page.locator(v) : page.getByText(v);
}

/** Куда уходит фокус за 15 нажатий Tab вне слоя data-top-layer (пусто — лист держит фокус). */
export async function tabsOutsideTopLayer(page: Page): Promise<string[]> {
  const outside: string[] = [];
  for (let i = 0; i < 15; i += 1) {
    await page.keyboard.press('Tab');
    const where = await page.evaluate(() => {
      const el = document.activeElement;
      return el?.closest('[data-top-layer]')
        ? null
        : (el?.textContent ?? '').trim().slice(0, 30) || el?.tagName || '';
    });
    if (where !== null) outside.push(where);
  }
  return outside;
}
