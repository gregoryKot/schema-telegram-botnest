// «Ещё» на телефоне 390×844 — главное без прокрутки (владелец 2026-11, К10 «путь клиента»):
// три группы, «Мне очень плохо» и служебная строка (профиль, настройки, «Зачем это всё») — над нижней панелью.
// Предложения (терапия, вход для сайта, значок) могут уходить ниже. Раскладка — webapp/src/styles/client-more.css.
import { test, expect } from './support/test';

test('390×844, пустой аккаунт: группы, кризисный вход и служебное — над нижней панелью', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/more');
  const service = page.getByRole('navigation', { name: 'Настройки и помощь' });
  await expect(service).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const m = await page.evaluate(() => ({
    serviceBottom: document
      .querySelector('.cm-service')!
      .getBoundingClientRect().bottom,
    navTop: document.querySelector('.mobile-nav')!.getBoundingClientRect().top,
  }));
  expect(
    m.serviceBottom,
    'служебная строка ушла под нижнюю панель',
  ).toBeLessThanOrEqual(m.navTop);
});
