// Первый вход одним экраном (components/firstEntry): на 390×844 «Начать» влезает без прокрутки и
// ничем не накрыта, баннер куки ждёт конца; «вы» меняет обращение. jsdom раскладки не знает.
import { test, expect } from './support/test';
import { withFirstEntry } from './support/firstEntryData';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

test('новичок: один экран, «Начать» на месте, после него — «Сегодня»', async ({
  page,
  api,
}) => {
  withFirstEntry(api);
  await page.addInitScript(() => {
    localStorage.removeItem('why_seen_v1');
    localStorage.removeItem('cookie_consent');
  });
  await page.goto('/today');
  const screen = page.getByRole('dialog', { name: 'Первый вход и согласия' });
  const start = screen.getByRole('button', { name: 'Начать' });
  await expect(screen).toHaveCount(1);
  await expect(start).toBeDisabled();
  await expect(screen.getByText('Замечаю, чего не хватает')).toBeVisible();
  await expect(
    screen.getByRole('link', { name: /Политика конфиденциальности/ }),
  ).toBeInViewport();
  await expect(page.getByRole('dialog')).toHaveCount(1); // куки не накрывают
  await expect(start).toBeInViewport({ ratio: 1 });
  const boxes = screen.getByRole('checkbox');
  await expect(boxes).toHaveCount(2);
  await boxes.nth(0).check();
  await boxes.nth(1).check();
  await screen.getByRole('button', { name: 'на вы' }).click();
  await expect(start).toBeEnabled();
  await start.click();
  await expect(screen).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Трекер/ })).toBeVisible();
});
