// Браузерный смок карты режимов (@xyflow/react): юниты мокают холст, а подгонку вида и
// сохранение перетаскивания видит только настоящий холст. В v13 число в padding fitView
// стало пикселями — карта клиента открывалась впритык к краям, под панелью зума.
import type { Page } from '@playwright/test';
import { test, expect } from './support/test';
import { asTherapist, OFFLINE_CLIENT } from './support/therapistCabinet';

const META = {
  id: 1,
  title: 'Карта',
  kind: 'problem',
  createdAt: '2026-11-01T09:00:00.000Z',
  updatedAt: '2026-11-01T09:00:00.000Z',
};
const node = (
  id: string,
  type: string,
  x: number,
  y: number,
  label: string,
) => ({ id, type, position: { x, y }, data: { label } });
/** Карта шире любого экрана: целиком она входит только с уменьшением. */
const MAP = {
  ...META,
  nodes: [
    node('a', 'child', 0, 0, 'Уязвимый Ребёнок'),
    node('b', 'punitive', 1400, 0, 'Карающий Критик'),
    node('c', 'healthy', 0, 900, 'Здоровый Взрослый'),
    node('d', 'coping', 1400, 900, 'Отстранённый Защитник'),
  ],
  edges: [{ id: 'e1', source: 'a', target: 'b' }],
};

async function openClientMap(
  page: Page,
  api: { overrides: Map<string, unknown> },
  phone = false,
) {
  api.overrides.set('GET /api/therapy/my-mode-maps', [META]);
  api.overrides.set(`GET /api/therapy/my-mode-maps/${META.id}`, MAP);
  await page.goto('/schemas');
  if (phone) await page.getByRole('tab', { name: 'Режимы' }).click(); // на телефоне баннер — во вкладке
  await page
    .getByRole('button', { name: /Графические карты/ })
    .first()
    .click();
  await expect(page.locator('.react-flow__node')).toHaveCount(MAP.nodes.length);
}

const viewportScale = (page: Page) =>
  page
    .locator('.react-flow__viewport')
    .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);

test.describe('браузерный smoke: карта режимов', () => {
  test('у клиента карта открывается целиком и с полями', async ({
    page,
    api,
  }) => {
    await openClientMap(page, api);
    await expect.poll(() => viewportScale(page)).toBeLessThan(1);
    const pane = (await page.locator('.react-flow').boundingBox())!;
    for (const el of await page.locator('.react-flow__node').all()) {
      const b = (await el.boundingBox())!;
      expect(b.x - pane.x).toBeGreaterThan(pane.width * 0.05);
      expect(b.y - pane.y).toBeGreaterThan(pane.height * 0.05);
      expect(pane.x + pane.width - (b.x + b.width)).toBeGreaterThan(
        pane.width * 0.05,
      );
      expect(pane.y + pane.height - (b.y + b.height)).toBeGreaterThan(
        pane.height * 0.05,
      );
    }
  });

  test('у клиента на телефоне — читаемый фрагмент вокруг главной фигуры', async ({
    page,
    api,
  }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await openClientMap(page, api, true);
    await expect.poll(() => viewportScale(page)).toBeCloseTo(1.05, 2); // READABLE_ZOOM
    await expect(
      page.locator('.react-flow__node[data-id="a"]'),
    ).toBeInViewport();
  });

  test('у терапевта перетаскивание фигуры сохраняется', async ({
    page,
    api,
  }) => {
    await asTherapist(page, api);
    api.overrides.set(`GET /api/therapy/mode-maps/${OFFLINE_CLIENT.urlCode}`, [
      META,
    ]);
    api.overrides.set(`GET /api/therapy/mode-maps/map/${META.id}`, MAP);
    api.overrides.set(`PATCH /api/therapy/mode-maps/map/${META.id}`, MAP);
    await page.goto(`/cabinet/${OFFLINE_CLIENT.urlCode}/maps`);
    const figure = page.locator('.react-flow__node[data-id="a"]');
    await expect(figure).toBeVisible();
    // Нижние панели — внутри окна и с полем от края холста.
    const zoom = (await page
      .locator('.react-flow__panel.bottom.left')
      .boundingBox())!;
    const pane = (await page.locator('.react-flow').boundingBox())!;
    expect(zoom.x - pane.x).toBeGreaterThanOrEqual(12);
    expect(pane.y + pane.height - zoom.y - zoom.height).toBeGreaterThanOrEqual(
      12,
    );
    expect(zoom.y + zoom.height).toBeLessThan(page.viewportSize()!.height);
    const saved = page.waitForRequest(
      (r) =>
        r.method() === 'PATCH' && r.url().endsWith(`/mode-maps/map/${META.id}`),
    );
    const b = (await figure.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2 + 80, b.y + b.height / 2 + 50, {
      steps: 8,
    });
    await page.mouse.up();
    const body = (await saved).postDataJSON() as typeof MAP;
    const moved = body.nodes.find((n) => n.id === 'a')!;
    expect(moved.position.x).toBeGreaterThan(0);
    expect(moved.position.y).toBeGreaterThan(0);
  });

  test('у терапевта растянутая фигура сохраняет размер после перезагрузки', async ({
    page,
    api,
  }) => {
    await asTherapist(page, api);
    api.overrides.set(`GET /api/therapy/mode-maps/${OFFLINE_CLIENT.urlCode}`, [
      META,
    ]);
    api.overrides.set(`GET /api/therapy/mode-maps/map/${META.id}`, MAP);
    api.overrides.set(`PATCH /api/therapy/mode-maps/map/${META.id}`, MAP);
    await page.goto(`/cabinet/${OFFLINE_CLIENT.urlCode}/maps`);
    const figure = page.locator('.react-flow__node[data-id="c"]');
    await expect(figure).toBeVisible();
    const before = (await figure.boundingBox())!;
    await figure.click();
    const corner = figure.locator('.mm2-rs-handle.bottom.right');
    await expect(corner).toBeVisible();
    const saved = page.waitForRequest(
      (r) =>
        r.method() === 'PATCH' && r.url().endsWith(`/mode-maps/map/${META.id}`),
    );
    const h = (await corner.boundingBox())!;
    await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
    await page.mouse.down();
    await page.mouse.move(h.x + 120, h.y + 70, { steps: 8 });
    await page.mouse.up();
    const body = (await saved).postDataJSON() as typeof MAP;
    const size = (
      body.nodes.find((n) => n.id === 'c')!.data as {
        size?: { w: number; h: number };
      }
    ).size;
    expect(size?.w).toBeGreaterThan(0);
    const after = (await figure.boundingBox())!;
    expect(after.width).toBeGreaterThan(before.width + 40);
    const k = await viewportScale(page); // после перезагрузки «Показать всё» может дать другой зум

    api.overrides.set(`GET /api/therapy/mode-maps/map/${META.id}`, body); // сервер отдаёт то, что сохранили
    await page.reload();
    await expect(figure).toBeVisible();
    await expect(page.locator('.react-flow__node')).toHaveCount(
      MAP.nodes.length,
    );
    const k2 = await viewportScale(page);
    const reopened = (await figure.boundingBox())!;
    expect(reopened.width / k2).toBeCloseTo(after.width / k, -1);
    expect(reopened.height / k2).toBeCloseTo(after.height / k, -1);
  });
});
