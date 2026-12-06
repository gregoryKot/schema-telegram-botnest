// Рамка фокуса не вплотную к тексту на экранах с данными: лист записи дневника (шаг с полем),
// форма нового задания, вкладки админки, вкладки карточки клиента с записями. Обход Tab на 390
// и 1280; зазор рамка → текст меньше 4px — красное (support/focusGap.ts). Поля .ds-input/.pa-field
// не меряются: у них подчёркивание, а не кольцо.
import type { Page } from '@playwright/test';
import { test, expect } from './support/test';
import { tabWalkGaps, type GapHit } from './support/focusGap';
import { asAdmin } from './support/stubAdmin';
import { asTherapist, OFFLINE_CLIENT } from './support/therapistCabinet';
import {
  CABINET_DATA_FIXTURES,
  DATA_PLAN_TEXT,
  DATA_TASK_TEXT,
} from './support/cabinetData';
import type { StubApiHandle } from './support/stubApi';

const ADMIN_TABS = ['Аналитика', 'Запись', 'Статьи', 'Фото', 'Канал ЗВ'];
const CLIENT_TABS = [
  'Обзор',
  'Концептуализация',
  'План работы',
  'Графические карты',
  'Сессии',
  'Задания',
  'Схемы',
  'Записи клиента',
];

/** Карточка офлайн-клиента с заданием, записью сессии, пунктом плана и схемой случая. */
async function openCardWithData(page: Page, api: StubApiHandle): Promise<void> {
  await asTherapist(page, api);
  for (const [key, body] of Object.entries(CABINET_DATA_FIXTURES))
    api.overrides.set(key, body);
  await page.goto(`/cabinet/${OFFLINE_CLIENT.urlCode}`);
  await expect(page.getByText(DATA_TASK_TEXT).first()).toBeVisible();
}

/** Куда уходит фокус за 15 нажатий Tab вне листа с этим aria-label (пусто — трап держит). */
async function tabsOutside(page: Page, label: string): Promise<string[]> {
  const outside: string[] = [];
  for (let i = 0; i < 15; i += 1) {
    await page.keyboard.press('Tab');
    const where = await page.evaluate((l) => {
      const el = document.activeElement;
      return el?.closest(`[role="dialog"][aria-label="${l}"]`)
        ? null
        : (el?.textContent ?? '').trim().slice(0, 30) || el?.tagName || '';
    }, label);
    if (where !== null) outside.push(where);
  }
  return outside;
}

// Мастера дневника из листа записи: тег → «Заполнить подробно →»; выбор режима — тег «Режим» → «Дальше».
const DIARY_WIZARDS: [string, string, boolean][] = [
  ['Схема', 'Дневник схем', true],
  ['Режим', 'Дневник режимов', true],
  ['Благодарность', 'Дневник благодарности', true],
  ['Режим', 'Дневник режимов', false],
];

for (const width of [390, 1280]) {
  test.describe(`рамка фокуса не вплотную к тексту, ${width}px`, () => {
    test.use({ viewport: { width, height: 844 } });
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem('why_seen_v1', '1'));
    });

    test('лист записи дневника: шаг с полем', async ({ page }) => {
      await page.goto('/diary');
      await page.getByRole('button', { name: 'Записать' }).first().click();
      await expect(
        page.getByPlaceholder(/Можно одним предложением/),
      ).toBeVisible();
      expect(await tabWalkGaps(page)).toEqual([]);
      // Лист держит фокус: ни один Tab не уводит в фон (навигация, «Поговорить →»).
      expect(await tabsOutside(page, 'Дневник')).toEqual([]);
    });

    for (const [tag, label, detailed] of DIARY_WIZARDS) {
      test(`${label} (${detailed ? 'мастер' : 'выбор режима'}) держит фокус`, async ({
        page,
      }) => {
        await page.goto('/diary');
        await page.getByRole('button', { name: 'Записать' }).first().click();
        await page.getByRole('radio', { name: tag }).click();
        if (detailed) {
          await page
            .getByRole('button', { name: 'Заполнить подробно →' })
            .click();
        } else {
          await page
            .getByPlaceholder(/Можно одним предложением/)
            .fill('Тяжёлый разговор с коллегой');
          await page.getByRole('button', { name: 'Дальше' }).click();
        }
        await expect(page.getByRole('dialog', { name: label })).toBeVisible();
        expect(await tabsOutside(page, label)).toEqual([]);
      });
    }

    test('трекер потребностей держит фокус', async ({ page }) => {
      await page.goto('/today');
      await page.getByRole('button', { name: /^Трекер/ }).click();
      await expect(
        page.getByRole('dialog', { name: 'Трекер потребностей' }),
      ).toBeVisible();
      expect(await tabsOutside(page, 'Трекер потребностей')).toEqual([]);
    });

    test('форма нового задания', async ({ page, api }) => {
      await openCardWithData(page, api);
      await page.getByRole('button', { name: '+ Задание' }).first().click();
      await expect(
        page.getByRole('button', { name: 'Назначить задание' }),
      ).toBeVisible();
      expect(await tabWalkGaps(page)).toEqual([]);
    });

    test('админка: все вкладки', async ({ page, api }) => {
      asAdmin(api);
      await page.goto('/admin');
      await page.getByPlaceholder('Ключ').fill('stub-key');
      await page.getByRole('button', { name: 'Войти' }).click();
      const hits: (GapHit & { tab: string })[] = [];
      for (const tab of ADMIN_TABS) {
        await page.getByRole('button', { name: tab, exact: true }).click();
        await page.waitForLoadState('networkidle');
        hits.push(...(await tabWalkGaps(page)).map((h) => ({ tab, ...h })));
      }
      expect(hits).toEqual([]);
    });

    test('карточка клиента с данными: все вкладки', async ({ page, api }) => {
      await openCardWithData(page, api);
      const hits: (GapHit & { tab: string })[] = [];
      for (const tab of CLIENT_TABS) {
        await page
          .getByRole('tab', { name: new RegExp(`^${tab}`) })
          .first()
          .click();
        await page.waitForLoadState('networkidle');
        if (tab === 'План работы')
          await expect(page.getByText(DATA_PLAN_TEXT).first()).toBeVisible();
        hits.push(...(await tabWalkGaps(page)).map((h) => ({ tab, ...h })));
      }
      expect(hits).toEqual([]);
    });
  });
}
