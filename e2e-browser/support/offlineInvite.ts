// Путь «пригласить офлайн-клиента из его карточки» — один на смок PR-CI
// (стаб API, therapy-smoke.spec.ts) и живой проход (e2e-browser/live/offline-invite.spec.ts):
// переедет или переименуется кнопка — краснеет смок в PR, а не ночь.
import { expect, type Locator, type Page } from '@playwright/test';

/** «Обзор» карточки офлайн-клиента → раскрыть приглашение → создать; возвращает код на экране. */
export async function inviteOfflineClient(page: Page): Promise<Locator> {
  await page
    .getByRole('button', { name: 'Пригласить в приложение', exact: true })
    .click();
  // Раскрытая ссылка называется «Приглашение»: дальше одноимённая кнопка одна, внутри блока.
  await expect(
    page.getByRole('button', { name: 'Приглашение', exact: true }),
  ).toHaveAttribute('aria-expanded', 'true');
  await page
    .getByRole('button', { name: 'Пригласить в приложение', exact: true })
    .click();
  const code = page
    .locator('code')
    .filter({ hasText: /^[0-9A-F]{12}$/ })
    .first();
  await expect(code).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(/Ждёт подключения/)).toBeVisible();
  return code;
}
