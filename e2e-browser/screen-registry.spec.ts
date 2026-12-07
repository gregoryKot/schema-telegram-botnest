// Реестр экранов на стабе: каждая запись webapp/src/screens/screenRegistry.ts открывается своими
// шагами (route + steps) и даёт видимый лист. Рамки (kind 'frame') открывают потребители — их
// не гоняем. Запись, которую стаб открыть не может, стоит в SKIP с причиной (строка docs/BACKLOG.md).
// PR-CI открывает каждую STEP-ю запись, nightly (SCREEN_WALK=full) — все.
import { test, expect } from './support/test';
import { SCREENS } from '../webapp/src/screens/screenRegistry';
import { SKIP } from './support/screenRegistrySkip';
import {
  OPENABLE,
  countLayers,
  openScreen,
  seeLocator,
} from './support/screenOpen';

const FULL = process.env.SCREEN_WALK === 'full';
// Шаги называют счётчики свёрток по месяцу («Трекер: 6 отметок» — 14 дней стаба, 6 из них в
// декабре): день прогона фиксирован, местный полдень — без перехода суток в любой зоне.
test.use({ now: new Date(2026, 11, 6, 12) });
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

runnable.forEach((s, i) => {
  if (!OPENABLE.includes(s) || i % STEP !== 0) return;
  test.describe(() => {
    if (s.who === 'guest') test.use({ session: 'anonymous' });
    test(`${s.id}: ${s.open}`, async ({ page, api }) => {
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
    });
  });
});
