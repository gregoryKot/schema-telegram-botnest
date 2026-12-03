// #root собранного index.html до первого рендера: пустой или с экраном загрузки
// (#boot — знак продукта, webapp/index.html). Сверка с настоящим файлом — в спеках
// home-seo.middleware, article-seo.render и practice-index-html.

/** Экран загрузки продукта; внутри один `</div>` — его собственный. */
export const BOOT_SCREEN = /<div id="boot">[\s\S]*?<\/div>/;

/** #root с экраном загрузки или пустой (группа 1 — экран загрузки, если есть). */
export const SPA_ROOT = new RegExp(
  `<div id="root">(${BOOT_SCREEN.source})?</div>`,
);

/** Текст для краулера: остаётся в HTML, человеку скрыт (`.seo-text` в webapp/index.html), экран загрузки
 *  стоит на месте — иначе до React виден голый текст без стилей. Для replace(SPA_ROOT, …). */
export const seoRoot =
  (inner: string, after = '') =>
  (_m: string, boot?: string): string =>
    `<div id="root">${boot ?? ''}<div class="seo-text">${inner}</div></div>${after}`;
