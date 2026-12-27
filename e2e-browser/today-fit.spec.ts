// «Сегодня» на телефоне — один экран без прокрутки (владелец 2026-11-06).
//
// На iPhone в установленном приложении страница уезжала на ~70px, и шапка
// пряталась под статус-бар: нижнее поле .ds-page стояло поверх зазора над
// панелью. Высоту считает только браузер (jsdom CSS не исполняет), поэтому
// замер — здесь, на прод-сборке. Раскладка — webapp/src/styles/client-today.css.
//
// Вырез и статус-бар Chromium не эмулирует: --safe-top/--safe-bottom ставим
// сами, значениями iPhone в standalone-режиме. Данные — самые длинные из
// обычных: имя, подпись дневника «Последняя запись — <дата>» в три строки.
import { test, expect } from './support/test';
import { FIXTURES } from './support/stubFixtures';

const PHONES = [
  {
    name: 'iPhone 15, установленное приложение',
    width: 393,
    height: 852,
    top: 59,
    bottom: 34,
  },
  {
    name: 'iPhone 13 mini, установленное приложение',
    width: 375,
    height: 812,
    top: 50,
    bottom: 34,
  },
  {
    name: 'iPhone SE, установленное приложение',
    width: 375,
    height: 667,
    top: 20,
    bottom: 0,
  },
  { name: 'Android 360×640', width: 360, height: 640, top: 0, bottom: 0 },
];

for (const phone of PHONES) {
  test(`${phone.name}: «Сегодня» без прокрутки, плитки над панелью`, async ({
    page,
    api,
  }) => {
    const profile = FIXTURES['GET /api/profile'] as Record<string, unknown>;
    api.overrides.set('GET /api/profile', { ...profile, name: 'Григорий' });
    const entryAt = new Date(Date.now() - 20 * 86_400_000).toISOString();
    api.overrides.set('GET /api/diary/gratitude', [
      {
        id: 1,
        date: entryAt.slice(0, 10),
        items: ['Тёплый чай'],
        createdAt: entryAt,
      },
    ]);

    await page.setViewportSize({ width: phone.width, height: phone.height });
    await page.goto('/today');
    // Запись в дневнике есть — лист «Зачем это всё» сам не открывается.
    await expect(page.getByText(/^Последняя запись — /)).toBeVisible();
    await page.addStyleTag({
      content: `:root { --safe-top: ${phone.top}px !important; --safe-bottom: ${phone.bottom}px !important; }`,
    });
    await page.evaluate(() => document.fonts.ready);

    const m = await page.evaluate(() => ({
      scroll: document.documentElement.scrollHeight,
      viewport: window.innerHeight,
      tilesBottom: document
        .querySelector('.pp-squares')!
        .getBoundingClientRect().bottom,
      navTop: document.querySelector('.mobile-nav')!.getBoundingClientRect()
        .top,
    }));
    expect(
      m.scroll,
      'страница длиннее экрана — появилась прокрутка',
    ).toBeLessThanOrEqual(m.viewport);
    expect(
      m.tilesBottom,
      'низ плиток ушёл под нижнюю панель',
    ).toBeLessThanOrEqual(m.navTop);
  });
}

// Карточка задания терапевта (today/TaskCard.tsx) и «Ещё N заданий». Задание показано целиком:
// короткое встаёт в один экран; при длинном (~120 знаков) «Начать» видна без прокрутки; очень длинное
// прокручивается страницей.
const TITLE = 'Записать три ситуации, где включается Карающий Критик';
const LONG_TITLE =
  'Собрать карточку о том вечере, когда партнёр долго не отвечает, и записать по пунктам, что известно точно, а что додумано';
const therapistTask = (id: number, text: string) => ({
  id,
  assignedBy: 'therapist',
  type: 'flashcard',
  text,
  targetDays: null,
  needId: null,
  dueDate: '2030-01-29',
  catalogId: null,
  done: null,
  completedAt: null,
  createdAt: '2026-12-22T10:00:00.000Z',
});

const CASES = [
  { name: 'с заданием терапевта — без прокрутки', text: TITLE, whole: true },
  { name: 'с длинным названием задания', text: LONG_TITLE, whole: false },
];

for (const { phone, task } of PHONES.flatMap((phone) =>
  CASES.map((task) => ({ phone, task })),
)) {
  test(`${phone.name}: ${task.name}, «Начать» на экране`, async ({
    page,
    api,
  }) => {
    const profile = FIXTURES['GET /api/profile'] as Record<string, unknown>;
    api.overrides.set('GET /api/profile', { ...profile, name: 'Григорий' });
    api.overrides.set('GET /api/therapy/tasks', [
      therapistTask(1, task.text),
      therapistTask(2, 'Письмо себе'),
      therapistTask(3, 'Безопасное место'),
    ]);
    const entryAt = new Date(Date.now() - 20 * 86_400_000).toISOString();
    api.overrides.set('GET /api/diary/gratitude', [
      {
        id: 1,
        date: entryAt.slice(0, 10),
        items: ['Тёплый чай'],
        createdAt: entryAt,
      },
    ]);

    await page.setViewportSize({ width: phone.width, height: phone.height });
    await page.goto('/today');
    await expect(page.getByText(/^запись /)).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Ещё 2 задания →' }),
    ).toBeVisible();
    await page.addStyleTag({
      content: `:root { --safe-top: ${phone.top}px !important; --safe-bottom: ${phone.bottom}px !important; }`,
    });
    await page.evaluate(() => document.fonts.ready);

    const m = await page.evaluate(() => {
      const box = (s: string) =>
        document.querySelector(s)!.getBoundingClientRect();
      return {
        scroll: document.documentElement.scrollHeight,
        viewport: window.innerHeight,
        tilesBottom: box('.pp-squares').bottom,
        startBottom: box('.tk-go').bottom,
        navTop: box('.mobile-nav').top,
        targets: ['.tk-go', '.tk-all', '.ct-main', '.pp-square'].map(
          (s) => box(s).height,
        ),
      };
    });
    if (task.whole) {
      expect(m.scroll, 'появилась прокрутка').toBeLessThanOrEqual(m.viewport);
      expect(m.tilesBottom, 'низ плиток ушёл под панель').toBeLessThanOrEqual(
        m.navTop,
      );
    }
    expect(m.startBottom, '«Начать» не видна').toBeLessThanOrEqual(m.navTop);
    for (const h of m.targets)
      expect(h, 'тап-цель меньше 44').toBeGreaterThanOrEqual(44);
  });
}

test('очень длинное задание: целиком, вширь не распирает, «Готово» достижима', async ({
  page,
  api,
}) => {
  api.overrides.set('GET /api/therapy/tasks', [
    therapistTask(1, LONG_TITLE.repeat(3)),
  ]);
  // Обучение первого входа иначе накрывает экран.
  await page.addInitScript(() => localStorage.setItem('why_seen_v1', '1'));
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/today');
  await expect(page.locator('.tk-title')).toBeVisible();
  const m = await page.evaluate(() => {
    const title = document.querySelector('.tk-title')!;
    return {
      cut: title.scrollHeight - title.clientHeight,
      wide: document.documentElement.scrollWidth - window.innerWidth,
    };
  });
  expect(m.cut, 'название обрезано').toBeLessThanOrEqual(2);
  expect(m.wide, 'страница шире экрана').toBeLessThanOrEqual(0);
  await page.locator('.tk-go').click({ trial: true });
});
