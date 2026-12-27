// Знак «Всё по схеме» — разомкнутая дуга-ладони держит круг на белой плитке (вариант Б,
// docs/design/PAPER_2026-11.md, «Язык знаков»). Один рисунок на все места:
// webapp/src/components/art/BrandMark.tsx (меню, вход, лендинг; цвета — токены),
// футер карточек шаринга (drawBrandMark ниже) и иконки webapp/public — favicon и PNG
// пишет scripts/generate-pwa-icons.mjs из brandMarkSvg. Сверка файла favicon.svg и цветов
// со светлыми токенами index.css — webapp/src/components/art/BrandMark.test.tsx.
// Цвета здесь значениями: в canvas и в файл иконки CSS-переменная не приходит (исключение
// check-color-drift для shared/src/share/). Импортов нет и TS только стираемый: модуль
// напрямую грузит node в скрипте иконок.

/** Сторона плитки в единицах рисунка и скругление её углов. */
export const MARK_VIEW = 512;
export const TILE_RX = 112;

/** Светлая тема index.css: --bg, --accent, --art-coral. */
export const BRAND_HEX = {
  paper: '#ffffff',
  arc: '#5b3df5',
  core: '#ff7a59',
} as const;

/** Дуга-ладони: центр, радиус, толщина; разрыв 84° вверху справа. Углы в градусах
 *  по-канвасному: 0 — вправо, рост — по часовой. */
export const ARC = {
  cx: 250,
  cy: 276,
  r: 124,
  width: 70,
  from: -18,
  to: 258,
} as const;
/** Круг в ладонях — детская часть, о которой заботятся. */
export const CORE = { cx: 238, cy: 300, r: 60 } as const;

/** Посадка знака на плитке: масштаб, точка рисунка (ox, oy) встаёт в центр. */
export const MARK_FIT = { scale: 1.18, ox: 250, oy: 278 } as const;
export const FIT_TRANSFORM = `translate(256 256) scale(${MARK_FIT.scale}) translate(${-MARK_FIT.ox} ${-MARK_FIT.oy})`;

const rad = (deg: number) => (deg * Math.PI) / 180;
const fix = (v: number) => Number(v.toFixed(1));
const onArc = (deg: number) =>
  `${fix(ARC.cx + ARC.r * Math.cos(rad(deg)))} ${fix(ARC.cy + ARC.r * Math.sin(rad(deg)))}`;

export const ARC_D = `M${onArc(ARC.from)} A${ARC.r} ${ARC.r} 0 1 1 ${onArc(ARC.to)}`;

export interface MarkOpts {
  /** Квадрат без скругления: маску накладывает система (maskable, apple-touch-icon). */
  bleed?: boolean;
}

/** Файл SVG знака — favicon.svg и источник PNG-иконок. */
export function brandMarkSvg({ bleed = false }: MarkOpts = {}): string {
  const C = BRAND_HEX;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MARK_VIEW} ${MARK_VIEW}">`,
    `  <rect width="${MARK_VIEW}" height="${MARK_VIEW}"${bleed ? '' : ` rx="${TILE_RX}"`} fill="${C.paper}"/>`,
    `  <g transform="${FIT_TRANSFORM}">`,
    `    <path d="${ARC_D}" fill="none" stroke="${C.arc}" stroke-width="${ARC.width}" stroke-linecap="round"/>`,
    `    <circle cx="${CORE.cx}" cy="${CORE.cy}" r="${CORE.r}" fill="${C.core}"/>`,
    '  </g>',
    '</svg>',
    '',
  ].join('\n');
}

/** Знак на canvas: плитка size×size с левым верхним углом в (x, y). */
export function drawBrandMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
) {
  const k = size / MARK_VIEW;
  const s = MARK_FIT.scale * k;
  const px = (u: number) => x + (256 + (u - MARK_FIT.ox) * MARK_FIT.scale) * k;
  const py = (v: number) => y + (256 + (v - MARK_FIT.oy) * MARK_FIT.scale) * k;
  ctx.save();
  ctx.fillStyle = BRAND_HEX.paper;
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, TILE_RX * k);
  ctx.fill();
  ctx.strokeStyle = BRAND_HEX.arc;
  ctx.lineWidth = ARC.width * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(px(ARC.cx), py(ARC.cy), ARC.r * s, rad(ARC.from), rad(ARC.to));
  ctx.stroke();
  ctx.fillStyle = BRAND_HEX.core;
  ctx.beginPath();
  ctx.arc(px(CORE.cx), py(CORE.cy), CORE.r * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
