// Обход листов «Справочника» терапевта на телефоне и компьютере: каждая вкладка раздела, каждая
// группа, лист записи и все его вкладки. Краснеет на пункте списка короче 5 знаков («1. ещё»),
// пустой вкладке листа, сыром id вместо названия и горизонтальной прокрутке. Юнит-сверки данных —
// guideDataClean.test.ts; здесь — то, что видно только в отрисованном листе.
// PR-CI открывает каждую STEP-ю запись (плюс первую каждой вкладки), nightly (GUIDE_WALK=full) — все.
// GUIDE_WALK_SHOTS=<папка> — снимок каждой вкладки открытого листа (размер-вкладка-id.png); в CI выключено.
import { join } from 'node:path';
import type { Locator, Page } from '@playwright/test';
import { test, expect } from './support/test';
import { asTherapist } from './support/therapistCabinet';

const FULL = process.env.GUIDE_WALK === 'full';
const SHOTS = process.env.GUIDE_WALK_SHOTS;
const fileSafe = (s: string): string => s.replace(/[^\p{L}\p{N}_-]+/gu, '_');
const STEP = FULL ? 1 : 6;
const SIZES = [
  { name: 'телефон 390', width: 390, height: 844, offset: 0 },
  { name: 'компьютер 1280', width: 1280, height: 800, offset: 3 },
];

/** Известные дефекты контента: «запись: проблема» → строка docs/BACKLOG.md. Починили — строку убрать. */
const KNOWN = new Set<string>([]);

/** Латинский id в видимом тексте: snake_case или camelCase (ids справочника такие; kebab — английские слова в названиях статей). */
const RAW_ID = /\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b|\b[a-z]+[A-Z][a-zA-Z]*\b/g;

/** Проверки открытого листа на текущей вкладке; возвращает найденное. */
async function inspect(page: Page): Promise<string[]> {
  return page.evaluate((rawIdSrc) => {
    const out: string[] = [];
    const body = [...document.querySelectorAll<HTMLElement>('.cfs-body')].pop();
    if (!body) return ['лист не открылся'];
    const sheet = body.parentElement ?? body;
    const panel =
      body.querySelector<HTMLElement>('.gd-panel:not([hidden])') ?? body;
    const text = panel.innerText.trim();
    if (text.length === 0) out.push('пустая вкладка');
    for (const li of panel.querySelectorAll<HTMLElement>('li')) {
      const t = li.innerText.trim();
      if (t.length < 5) out.push(`пункт короче 5 знаков: «${t}»`);
    }
    const head = sheet.querySelector<HTMLElement>('.cfs-head')?.innerText ?? '';
    const ids = `${head}\n${text}`.match(new RegExp(rawIdSrc, 'g')) ?? [];
    for (const id of new Set(ids)) out.push(`сырой id: ${id}`);
    const doc = document.documentElement;
    if (doc.scrollWidth > window.innerWidth + 1)
      out.push(
        `прокрутка вбок: страница ${doc.scrollWidth} > ${window.innerWidth}`,
      );
    if (body.scrollWidth > body.clientWidth + 1)
      out.push(
        `прокрутка вбок: лист ${body.scrollWidth} > ${body.clientWidth}`,
      );
    return out;
  }, RAW_ID.source);
}

/** Открытый лист: каждую его вкладку — на проверку; затем «Закрыть». */
async function walkSheet(
  page: Page,
  where: string,
  found: string[],
  shot?: string,
): Promise<void> {
  const body = page.locator('.cfs-body').last();
  await expect(body, where).toBeVisible();
  const tabs = page.locator('.cfs-body .gd-tabs [role="tab"]');
  const n = await tabs.count();
  for (let t = 0; t < Math.max(n, 1); t++) {
    let label = '';
    if (n > 0) {
      const tab = tabs.nth(t);
      label = ` › ${(await tab.innerText()).trim()}`;
      await tab.click();
      await expect(tab).toHaveAttribute('aria-selected', 'true');
    }
    if (SHOTS && shot)
      await page.screenshot({
        path: join(SHOTS, `${shot}${t > 0 ? `-${t + 1}` : ''}.png`),
      });
    for (const p of await inspect(page)) {
      const key = `${where}${label}: ${p}`;
      if (!KNOWN.has(key)) found.push(key);
    }
  }
  await page.locator('.cfs-back, .cfs-close, .cfs-x').last().click();
  await expect(page.locator('.cfs-body')).toHaveCount(0);
}

/** Записи раскрытого списка: строки плиток и листы раскрытой карточки группы. */
const leaves = (page: Page): Locator =>
  page.locator('.gr-list button.gr-leaf, .gr-list button.gr-row:not(.gr-card)');

for (const size of SIZES) {
  test(`${size.name}: листы «Справочника» без пустых вкладок, сырых id и прокрутки вбок`, async ({
    page,
    api,
  }) => {
    test.setTimeout(FULL ? 15 * 60_000 : 4 * 60_000);
    await asTherapist(page, api); // кабинет с офлайн-клиентом (support/therapistCabinet.ts)
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto('/cabinet/guide');
    await expect(
      page.getByRole('heading', { name: 'Справочник' }),
    ).toBeVisible();

    const found: string[] = [];
    let seen = 0;
    let opened = 0;
    const sections = page
      .getByRole('tablist', { name: 'Разделы справочника' })
      .getByRole('tab');
    await expect(sections.first()).toBeVisible(); // тексты справочника — ленивый чанк
    const sectionCount = await sections.count();
    expect(sectionCount).toBeGreaterThan(3);
    for (let s = 0; s < sectionCount; s++) {
      const section = sections.nth(s);
      const sectionName = (await section.innerText()).trim();
      await section.click();
      await expect(section).toHaveAttribute('aria-selected', 'true');
      if (sectionName === 'Перед сессией') continue; // плитки-ярлыки: их листы обходятся в своих разделах
      const cards = page.locator('.gr-list button.gr-card');
      const cardCount = await cards.count();
      // Без карточек групп (плитки) — один проход по всем строкам.
      for (let c = 0; c < Math.max(cardCount, 1); c++) {
        let group = '';
        if (cardCount > 0) {
          const card = cards.nth(c);
          group = ` › ${(await card.locator('.ds-list-title').first().innerText()).trim()}`;
          await card.click();
          await expect(page.locator('.gr-fold.is-open')).toHaveCount(1);
        }
        const rows = leaves(page);
        const rowCount = await rows.count();
        expect(rowCount, `${sectionName}${group}: записей нет`).toBeGreaterThan(
          0,
        );
        for (let r = 0; r < rowCount; r++) {
          const first = c === 0 && r === 0;
          if (!first && (seen + size.offset) % STEP !== 0) {
            seen++;
            continue;
          }
          seen++;
          const row = rows.nth(r);
          const name = (await row.locator('.ds-list-title').innerText()).trim();
          const id = (await row.getAttribute('data-id')) ?? name;
          await row.click();
          const shot = fileSafe(`${size.width}-${sectionName}-${id}`);
          await walkSheet(
            page,
            `${sectionName}${group} › ${name}`,
            found,
            shot,
          );
          opened++;
        }
      }
    }
    // Обход дошёл до справочника целиком: записей сотни, а не горстка с первой вкладки.
    expect(seen).toBeGreaterThan(250);
    expect(opened).toBeGreaterThanOrEqual(Math.floor(seen / STEP));
    expect(found, `найдено ${found.length}:\n${found.join('\n')}`).toEqual([]);
  });
}
