// «Поделиться» и «Скачать PDF» на итоге упражнения (инцидент 2026-12-29, docs/INCIDENTS.md):
// молчащая шторка не держит кнопку, PDF после неё скачивается, меню бланков видно поверх листа,
// а сбой сборки листа не уносит экран перезагрузкой.
import type { Page } from '@playwright/test';
import { test, expect } from './support/test';

async function finishExercise(page: Page) {
  await page.goto('/practice');
  await page.getByRole('button', { name: /Безопасное место/ }).click();
  await page.locator('textarea').first().fill('Дача');
  await page.locator('#safe-place-see').fill('Веранда');
  await page.getByRole('button', { name: 'Сохранить место' }).click();
  await expect(
    page.getByRole('button', { name: 'Закрыть' }).first(),
  ).toBeVisible();
}

test('шторка молчит: «Поделиться» снова живая, PDF скачивается', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.assign(Navigator.prototype, {
      canShare: () => true,
      share: () => new Promise(() => {}),
    });
  });
  await page.goto('/more');
  await page.getByRole('button', { name: 'Настройки' }).first().click();
  await page.getByRole('button', { name: /Пригласить друга/ }).click();
  const share = page
    .locator('.sheet-modal-box')
    .getByRole('button', { name: 'Поделиться' });
  await share.click();
  await expect(share).toBeEnabled();

  await finishExercise(page);
  const file = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Скачать PDF' }).click();
  expect((await file).suggestedFilename()).toMatch(/\.pdf$/);
});

test('сборщик листа пропал после выкладки: экран на месте, причина у кнопки', async ({
  page,
}) => {
  await page.route(/assets\/makePdf/, (r) => r.fulfill({ status: 404 }));
  await page.route('**/api/client-errors', (r) => r.fulfill({ status: 204 }));
  page.removeAllListeners('request'); // отчёт о сбое здесь ожидаем
  await finishExercise(page);
  await page.getByRole('button', { name: 'Скачать PDF' }).click();
  await expect(page.getByRole('status')).toContainText('Лист не собрался');
  await expect(page.getByRole('button', { name: 'Скачать PDF' })).toBeEnabled();
});

for (const width of [390, 1440])
  test(`меню бланков открывается поверх листа (${width})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/practice');
    await page.getByRole('button', { name: /Задания и цели/ }).click();
    await page
      .getByRole('button', { name: /Поставить цель/ })
      .first()
      .click();
    await page
      .getByRole('radio', { name: /Дневник/ })
      .or(page.getByRole('button', { name: /^Дневник/ }))
      .first()
      .click();
    await page.getByRole('button', { name: 'Бланк PDF' }).click();
    const file = page.waitForEvent('download');
    await page
      .getByRole('menuitem', { name: 'Дневник схем' })
      .click({ timeout: 5000 });
    expect((await file).suggestedFilename()).toMatch(/\.pdf$/);
  });
