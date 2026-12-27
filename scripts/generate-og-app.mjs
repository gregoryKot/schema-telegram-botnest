// Превью ссылки на продукт (og:image, 1200×630): локальный HTML со шрифтами сайта, снимок Playwright.
// Запуск: node scripts/generate-og-app.mjs; при смене картинки меняется и имя файла (кэш мессенджеров).
import { chromium } from '@playwright/test';
import { readFileSync } from 'fs';
import { join } from 'path';
import { BRAND_HEX, brandMarkSvg } from '../shared/src/share/kit/brandMark.ts';

const PUBLIC = join(import.meta.dirname, '..', 'webapp', 'public');
const mark = brandMarkSvg().replace(BRAND_HEX.paper, '#ffffff');
const face = (family, file, weight) =>
  ['latin', 'cyrillic']
    .map((set) => {
      const data = readFileSync(join(PUBLIC, 'fonts', `${file}-${set}-${weight}-normal.woff2`));
      const range = set === 'cyrillic' ? 'U+0400-04FF' : 'U+0000-00FF, U+2000-206F';
      return `@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff2;base64,${data.toString('base64')});unicode-range:${range}}`;
    })
    .join('');

const html = `<!doctype html><meta charset="utf-8"><style>
${face('Geologica', 'geologica', 600)}${face('Onest', 'onest', 400)}${face('Onest', 'onest', 600)}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1200px;height:630px;position:relative;background:#fff;color:#17161c;font-family:Onest}
div,p{position:absolute;white-space:nowrap}
svg{display:block;width:100%;height:100%}
.logo{left:76px;top:64px;width:64px;height:64px;border-radius:16px;overflow:hidden;box-shadow:0 0 0 1px #eceaf2}
.name{left:160px;top:76px;font:600 34px/40px Geologica}
h1{position:absolute;left:76px;top:190px;font:600 60px/76px Geologica;letter-spacing:-.01em;white-space:nowrap}
h1 b{font-weight:600;color:#5b3df5;text-decoration:underline;text-decoration-thickness:6px;text-underline-offset:12px}
.sub{left:76px;top:378px;font-size:27px;line-height:40px;color:#5e5b6b}
.url{left:76px;top:534px;font:600 24px/32px Onest;color:#3f3c4b}
.url::before{content:'';display:inline-block;width:12px;height:12px;border-radius:50%;background:#5b3df5;margin-right:14px}
.tile{left:830px;top:165px;width:300px;height:300px;border-radius:28px;background:#f4f3f8;padding:30px}
.tile svg{border-radius:52px}
</style>
<div class="logo">${mark}</div><div class="name">Всё по схеме</div>
<h1>Почему со мной <b>снова</b><br>это происходит?</h1>
<p class="sub">Бесплатное приложение для работы со схемами:<br>дневники, трекер потребностей, тест и практики</p>
<div class="url">schemehappens.ru</div>
<div class="tile">${mark}</div>`;

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: join(PUBLIC, 'og-app-v2.jpg'), type: 'jpeg', quality: 92 });
await browser.close();
