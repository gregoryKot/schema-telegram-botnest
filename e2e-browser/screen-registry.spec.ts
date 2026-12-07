// Реестр экранов на стабе: каждая запись webapp/src/screens/screenRegistry.ts открывается своими
// шагами (route + steps) и даёт видимый лист. Рамки (kind 'frame') открывают потребители — их
// не гоняем. Запись, которую стаб открыть не может, стоит в SKIP с причиной (строка docs/BACKLOG.md).
// PR-CI открывает каждую STEP-ю запись, nightly (SCREEN_WALK=full) — все.
import type { Page } from '@playwright/test';
import { test, expect } from './support/test';
import { asTherapist, OFFLINE_CLIENT } from './support/therapistCabinet';
import {
  SCREENS,
  type OpenStep,
  type ScreenEntry,
} from '../webapp/src/screens/screenRegistry';
import { SKIP } from './support/screenRegistrySkip';
import { SCREEN_DATA } from './support/screenRegistryData';

const FULL = process.env.SCREEN_WALK === 'full';
// Шаги называют счётчики свёрток по месяцу («Трекер: 6 отметок» — 14 дней стаба, 6 из них в
// декабре): день прогона фиксирован, местный полдень — без перехода суток в любой зоне.
test.use({ now: new Date(2026, 11, 6, 12) });
const STEP = FULL ? 1 : 4;

/** Листы и диалоги поверх страницы: aria-modal или fixed-слой не меньше четверти окна. */
function countLayers(page: Page): Promise<number> {
  return page.evaluate(() => {
    const area = window.innerWidth * window.innerHeight;
    return [...document.querySelectorAll<HTMLElement>('body *')].filter(
      (el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return false;
        if (el.getAttribute('aria-modal') === 'true') return true;
        return (
          getComputedStyle(el).position === 'fixed' &&
          r.width * r.height >= area / 4
        );
      },
    ).length;
  });
}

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

async function setup(
  page: Page,
  s: ScreenEntry,
  api: Parameters<typeof asTherapist>[1],
): Promise<void> {
  if (s.who === 'therapist' || s.who === 'therapist-new')
    await asTherapist(page, api);
  SCREEN_DATA[s.id]?.(api);
  const seen = s.who !== 'new' && s.who !== 'therapist-new';
  await page.addInitScript((tourSeen) => {
    try {
      if (tourSeen) localStorage.setItem('why_seen_v1', '1');
      else localStorage.removeItem('therapist_privacy_disclaimer_seen');
    } catch {
      // about:blank до первой навигации: у документа нет хранилища.
    }
  }, seen);
}

const runnable = SCREENS.filter((s) => s.kind !== 'frame');

test('у каждой записи реестра есть шаги открытия или причина в SKIP', () => {
  const ids = new Set(SCREENS.map((s) => s.id));
  const orphan = runnable
    .filter((s) => !s.steps && !(s.id in SKIP))
    .map((s) => s.id);
  const stale = Object.keys(SKIP).filter(
    (id) => !ids.has(id) || SCREENS.find((s) => s.id === id)?.steps,
  );
  expect({ orphan, stale }).toEqual({ orphan: [], stale: [] });
});

runnable.forEach((s, i) => {
  if (!s.steps || s.id in SKIP) return;
  if (i % STEP !== 0) return;
  test.describe(() => {
    if (s.who === 'guest') test.use({ session: 'anonymous' });
    test(`${s.id}: ${s.open}`, async ({ page, api }) => {
      await setup(page, s, api);
      await page.goto(s.route.replace(':clientId', OFFLINE_CLIENT.urlCode));
      await page.locator('#root > *').first().waitFor();
      await page.waitForLoadState('networkidle');
      // Слои считаются перед последним шагом: под-лист обязан встать поверх родителя.
      const steps = s.steps ?? [];
      for (const step of steps.slice(0, -1)) await runStep(page, step);
      const before = s.see ? 0 : await countLayers(page);
      for (const step of steps.slice(-1)) await runStep(page, step);
      if (s.see) {
        const [kind, value] = [
          s.see.slice(0, s.see.indexOf(':')),
          s.see.slice(s.see.indexOf(':') + 1),
        ];
        const sign =
          kind === 'css' ? page.locator(value) : page.getByText(value);
        await expect(sign.first()).toBeVisible();
      } else {
        await expect
          .poll(() => countLayers(page), { message: 'лист не открылся' })
          .toBeGreaterThan(before);
      }
    });
  });
});
