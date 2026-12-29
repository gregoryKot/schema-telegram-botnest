import { expect, type Page } from '@playwright/test';

/** Новичок с пройденными согласиями видит окно первого входа (путь) раньше остального: пройти кнопкой «Начать». */
export async function passFirstEntry(c: Page) {
  const entry = c.getByRole('dialog', { name: 'Первый вход' });
  await expect(entry, 'окно первого входа у новичка').toBeVisible();
  await entry.getByRole('button', { name: 'Начать' }).click();
  await expect(entry).toBeHidden();
}
