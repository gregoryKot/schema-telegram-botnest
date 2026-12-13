// Ночная съёмка реестра экранов (webapp/src/screens/screenRegistry.ts): каждая открываемая запись —
// шагами реестра — снимается на 1920, 1440 и 390. Только nightly (SCREEN_SNAPSHOTS=1); в PR-прогоне
// пропускается. Снимки — screen-snapshots/<ширина>/<id>.png, артефакт джобы browser-smoke.
import { mkdirSync } from 'fs';
import { test } from './support/test';
import { OPENABLE, REGISTRY_NOW, openScreen } from './support/screenOpen';

const ON = process.env.SCREEN_SNAPSHOTS === '1';
test.use({ now: REGISTRY_NOW });
test.skip(!ON, 'съёмка реестра — только nightly (SCREEN_SNAPSHOTS=1)');

for (const [width, height] of [
  [1920, 1080],
  [1440, 900],
  [390, 844],
]) {
  test.describe(`снимки реестра, ${width}px`, () => {
    test.use({ viewport: { width, height } });
    for (const s of OPENABLE) {
      test.describe(() => {
        if (s.who === 'guest') test.use({ session: 'anonymous' });
        test(s.id, async ({ page, api }) => {
          await openScreen(page, api, s);
          await page.waitForTimeout(300); // анимация листа
          const dir = `screen-snapshots/${width}`;
          mkdirSync(dir, { recursive: true });
          await page.screenshot({ path: `${dir}/${s.id}.png` });
        });
      });
    }
  });
}
