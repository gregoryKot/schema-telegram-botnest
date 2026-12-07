// Рамка фокуса не вплотную к тексту и ловушка фокуса: каждый лист реестра экранов (открытие —
// шаги webapp/src/screens/screenRegistry.ts, support/screenOpen.ts), плюс страницы вне реестра —
// форма нового задания, вкладки админки и карточки клиента. Обход Tab на 390 и 1280; зазор
// рамка → текст меньше 4px — красное (support/focusGap.ts); Tab из верхнего слоя в фон — красное.
// Поля .ds-input/.pa-field не меряются: у них подчёркивание, а не кольцо.
// Листы реестра: PR-CI — каждый STEP-й на ширину, nightly (SCREEN_WALK=full) — все.
import type { Page } from '@playwright/test';
import { test, expect } from './support/test';
import { tabWalkGaps, type GapHit } from './support/focusGap';
import {
  OPENABLE,
  REGISTRY_NOW,
  countLayers,
  markTopLayer,
  tabsOutsideTopLayer,
  openScreen,
  seeLocator,
} from './support/screenOpen';
import { asAdmin } from './support/stubAdmin';
import { asTherapist, OFFLINE_CLIENT } from './support/therapistCabinet';
import {
  CABINET_DATA_FIXTURES,
  DATA_PLAN_TEXT,
  DATA_TASK_TEXT,
} from './support/cabinetData';
import type { StubApiHandle } from './support/stubApi';

const FULL = process.env.SCREEN_WALK === 'full';
const STEP = FULL ? 1 : 4;

/** Известные находки «id: проверка» → причина (строка docs/BACKLOG.md); проверки — открытие,
 *  открытие@390, зазор, ловушка. Починили — убрать. */
const DESKTOP_STEPS =
  'шаги реестра — под раскладку компьютера: на 390 кнопки нет';
const KNOWN: Record<string, string> = {
  'breathing-sheet: открытие@390': DESKTOP_STEPS,
  'command-palette: открытие@390': DESKTOP_STEPS,
  'mode-about-sheet: открытие@390': DESKTOP_STEPS,
  'mode-ex-overlay: открытие@390': DESKTOP_STEPS,
  'mode-picker-sheet: открытие@390': DESKTOP_STEPS,
  'need-detail-sheet: открытие@390': DESKTOP_STEPS,
  'schema-flashcard: открытие@390': DESKTOP_STEPS,
  'settings: зазор': 'пункты бокового меню настроек: кольцо вплотную к тексту',
  'about-sheet: зазор':
    'пункты бокового меню настроек: кольцо вплотную к тексту',
  'flashcard-ex: зазор': 'карточка .sd-mode-card: кольцо внутри, текст под ним',
};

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

for (const width of [390, 1280]) {
  test.describe(`рамка фокуса не вплотную к тексту, ${width}px`, () => {
    test.use({ viewport: { width, height: 844 } });
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem('why_seen_v1', '1'));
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

test('исключения KNOWN ссылаются на листы реестра', () => {
  const ids = new Set(OPENABLE.map((s) => s.id));
  const stale = Object.keys(KNOWN).filter((k) => !ids.has(k.split(':')[0]));
  expect(stale).toEqual([]);
});

[390, 1280].forEach((width, w) => {
  test.describe(`листы реестра: фокус, ${width}px`, () => {
    test.use({ viewport: { width, height: 844 }, now: REGISTRY_NOW });
    OPENABLE.forEach((s, i) => {
      if ((i + w * 2) % STEP !== 0) return;
      test.describe(() => {
        if (s.who === 'guest') test.use({ session: 'anonymous' });
        test(s.id, async ({ page, api }) => {
          const skip =
            KNOWN[`${s.id}: открытие`] ??
            (width === 390 ? KNOWN[`${s.id}: открытие@390`] : undefined);
          test.skip(Boolean(skip), skip);
          await openScreen(page, api, s);
          if (s.see)
            await expect(seeLocator(page, s.see).first()).toBeVisible();
          else await expect.poll(() => countLayers(page)).toBeGreaterThan(0);
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(400); // въезд листа: фокус ставится по его концу
          const layer = await markTopLayer(page);
          const found: Record<string, unknown> = {};
          if (!KNOWN[`${s.id}: зазор`]) found.gap = await tabWalkGaps(page);
          if (layer && !KNOWN[`${s.id}: ловушка`])
            found.trap = await tabsOutsideTopLayer(page);
          expect(found).toEqual({
            ...(KNOWN[`${s.id}: зазор`] ? {} : { gap: [] }),
            ...(layer && !KNOWN[`${s.id}: ловушка`] ? { trap: [] } : {}),
          });
        });
      });
    });
  });
});
