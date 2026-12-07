// Реестр экранов на стабе: каждая запись webapp/src/screens/screenRegistry.ts открывается своими
// шагами (route + steps) и даёт видимый лист. Рамки (kind 'frame') открывают потребители — их
// не гоняем. Запись, которую стаб открыть не может, стоит в SKIP с причиной (строка docs/BACKLOG.md).
// PR-CI открывает каждую STEP-ю запись, nightly (SCREEN_WALK=full) — все.
import type { Page } from '@playwright/test';
import { test, expect } from './support/test';
import {
  SCREENS,
  type ScreenEntry,
} from '../webapp/src/screens/screenRegistry';
import type { StubApiHandle } from './support/stubApi';
import { SKIP } from './support/screenRegistrySkip';
import {
  OPENABLE,
  REGISTRY_NOW,
  countLayers,
  openScreen,
  seeLocator,
} from './support/screenOpen';

const FULL = process.env.SCREEN_WALK === 'full';
test.use({ now: REGISTRY_NOW });
const STEP = FULL ? 1 : 4;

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

/** Открывает запись шагами и ждёт её лист: знак see или новый слой поверх страницы. */
async function expectOpens(page: Page, api: StubApiHandle, s: ScreenEntry) {
  // Слои считаются перед последним шагом: под-лист обязан встать поверх родителя.
  let before = 0;
  await openScreen(page, api, s, async () => {
    if (!s.see) before = await countLayers(page);
  });
  if (s.see) {
    await expect(seeLocator(page, s.see).first()).toBeVisible();
  } else {
    await expect
      .poll(() => countLayers(page), { message: 'лист не открылся' })
      .toBeGreaterThan(before);
  }
}

runnable.forEach((s, i) => {
  if (!OPENABLE.includes(s) || i % STEP !== 0) return;
  test.describe(() => {
    if (s.who === 'guest') test.use({ session: 'anonymous' });
    test(`${s.id}: ${s.open}`, ({ page, api }) => expectOpens(page, api, s));
  });
});

// Шаги телефона (stepsPhone) — все, на 390: их больше нигде не гоняют на открытие.
test.describe('шаги телефона, 390px', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  OPENABLE.filter((s) => s.stepsPhone).forEach((s) => {
    test.describe(() => {
      if (s.who === 'guest') test.use({ session: 'anonymous' });
      test(`${s.id}: ${s.open}`, ({ page, api }) => expectOpens(page, api, s));
    });
  });
});
