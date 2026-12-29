// Силуэт загрузки совпадает с тем, что загрузится (владелец 2026-12-28): крупные блоки стоят на местах
// готового экрана, вид меняется один раз, ничего не сдвигается. Экраны — support/skeletonScreens.ts.
import { test, expect } from './support/test';
import {
  holdApi,
  holes,
  marks,
  pairs,
  unmarked,
  visit,
  waiting,
  watch,
} from './support/skeletonMatch';
import { SKELETON_SCREENS } from './support/skeletonScreens';

const SIZES = { 390: [390, 844], 1440: [1440, 900] } as const;

test.use({ now: new Date('2026-12-28T11:45:00Z') });

for (const s of SKELETON_SCREENS) {
  for (const width of [390, 1440] as const) {
    test(`${width}, ${s.name}: силуэт на местах экрана`, async ({
      page,
      api,
    }, testInfo) => {
      const [w, h] = SIZES[width];
      await page.setViewportSize({ width: w, height: h });
      await s.setup(page, api);
      if (s.again) await visit(page, s);
      const open = await holdApi(page, s.step);
      const state = await watch(page, s.root);
      const root = page.locator(s.root).first();
      const shoot = (name: string) =>
        page.screenshot({ path: testInfo.outputPath(`${name}.png`) });

      // Оболочка: ни один ответ ещё не пришёл.
      await page.goto(s.path);
      if (s.enter) {
        open(0);
        await s.enter(page);
      }
      await expect(waiting(page, s.root)).not.toHaveCount(0);
      await shoot('1-obolochka');
      const was = await marks(page, s.root);
      open(0);
      await s.shell(page);
      await expect(waiting(page, s.root)).not.toHaveCount(0);
      await shoot('2-siluet');
      const before = await root.boundingBox();
      // Последние данные приходят заметно позже остальных: вид между ними не меняется.
      open(1);
      await page.waitForTimeout(300);
      open(2);
      await expect(waiting(page, s.root)).toHaveCount(0);
      await expect(root).toBeVisible();
      await page.waitForTimeout(300);
      await shoot('3-gotovo');

      const { seen, shift } = await state();
      const differs = s.differs[width];
      const [skeleton] = seen;
      const ready = seen[seen.length - 1];
      const facts = JSON.stringify({ shift, seen });
      // Один вид — силуэт и экран совпали до пикселя.
      expect(
        seen.length,
        `видов содержимого больше двух: ${facts}`,
      ).toBeLessThanOrEqual(2);
      const now = await marks(page, s.root);
      expect(now.length, 'сверять нечего').toBeGreaterThan(0);
      expect(shift, 'раскладка сдвинулась при загрузке').toBeLessThanOrEqual(
        0.01,
      );
      const top = Math.abs(ready.top - (before?.y ?? NaN));
      expect(top, 'содержимое встало на другой высоте').toBeLessThanOrEqual(8);
      if (s.filled)
        expect(holes(ready.blocks), 'дыра в ряду плиток').toEqual([]);
      const { gone, added } = pairs(skeleton.blocks, ready.blocks);
      // Со второго входа и каждая строка текста стоит там, где стояла её полоса или подпись.
      if (s.again)
        expect(unmarked(was, now), 'строка не на месте силуэта').toEqual([]);
      const why = `${differs?.why ?? 'блок в блок'}: ${facts}`;
      expect(gone.length, `без пары в экране — ${why}`).toBe(
        differs?.gone ?? 0,
      );
      expect(added.length, `без пары в силуэте — ${why}`).toBe(
        differs?.added ?? 0,
      );
    });
  }
}
