// Подсказка первого входа на «Сегодня» (components/tour/FirstRunTour.tsx): вырез стоит на
// настоящем элементе, подпись не выходит за экран, Esc закрывает. jsdom раскладки не знает —
// поэтому браузер: телефон 390×844 со снимком каждого шага, 360×640 и компьютер.
import type { Page, TestInfo } from '@playwright/test';
import { test, expect } from './support/test';

const tour = (page: Page) => page.getByRole('dialog');

async function shoot(page: Page, testInfo: TestInfo, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: testInfo.outputPath(`phone-tour-${name}.png`),
    animations: 'disabled',
  });
}

/** Вырез совпадает с элементом шага (ждём конца прокрутки и перехода), подпись целиком на экране. */
async function expectStepFits(page: Page, target: string) {
  const vp = page.viewportSize()!;
  const el = page.locator(target).filter({ visible: true }).first();
  await expect
    .poll(async () => {
      const hole = await page.locator('.ft-hole').boundingBox();
      const box = await el.boundingBox();
      if (!hole || !box) return Infinity;
      return Math.max(
        Math.abs(hole.x + 6 - box.x),
        Math.abs(hole.y + 6 - box.y),
      );
    })
    .toBeLessThan(2);
  const cap = (await page.locator('.ft-cap').boundingBox())!;
  expect(cap.x).toBeGreaterThanOrEqual(0);
  expect(cap.y).toBeGreaterThanOrEqual(0);
  expect(cap.x + cap.width).toBeLessThanOrEqual(vp.width);
  expect(cap.y + cap.height).toBeLessThanOrEqual(vp.height);
}

const STEPS = [
  { name: 'Трекер', target: '[data-tour="tracker"]' },
  { name: 'Что случилось', target: '[data-tour="case"]' },
  { name: 'Дневник', target: '[data-tour="diary"]' },
  { name: 'Записи', target: 'nav a[href="/diary"]' },
];

test.describe('телефон', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('телефон: четыре шага по настоящим элементам, снимок каждого; пройдена — больше не открывается', async ({
    page,
  }, testInfo) => {
    await page.goto('/today');
    for (const [i, s] of STEPS.entries()) {
      await expect(tour(page)).toHaveAccessibleName(s.name);
      await expect(page.getByText(`Шаг ${i + 1} из 4`)).toBeVisible();
      await expectStepFits(page, s.target);
      await shoot(page, testInfo, `${i + 1}`);
      await page
        .getByRole('button', { name: i < 3 ? 'Дальше' : 'Начать' })
        .click();
    }
    await expect(tour(page)).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('button', { name: /^Трекер/ })).toBeVisible();
    await expect(tour(page)).toHaveCount(0);
    // Повторный запуск — «Зачем это?» на «Сегодня».
    await page.getByRole('button', { name: 'Зачем это?' }).click();
    await expect(tour(page)).toHaveAccessibleName('Трекер');
  });

  test('телефон 360×640: подпись на экране, фокус на «Дальше», Esc закрывает', async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto('/today');
    await expect(tour(page)).toHaveAccessibleName('Трекер');
    await expectStepFits(page, STEPS[0].target);
    await shoot(page, testInfo, '360');
    await expect(page.getByRole('button', { name: 'Дальше' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(tour(page)).toHaveCount(0);
  });
});

test('компьютер: «Записи» — в меню слева, подпись рядом с ним', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/today');
  await expect(tour(page)).toHaveAccessibleName('Трекер');
  for (let i = 0; i < 3; i++)
    await page.getByRole('button', { name: 'Дальше' }).click();
  await expect(tour(page)).toHaveAccessibleName('Записи');
  await expectStepFits(page, STEPS[3].target);
  await page.getByRole('button', { name: 'Подробнее' }).click();
  await expect(
    page.getByRole('dialog', { name: 'Зачем это всё' }),
  ).toBeVisible();
});
