// Иконки визитки (kotlarewski.gr) — знак «GK» кистью, не знак продукта (правило №19).
// index.html у хостов общий, а робот поиска JS не исполняет: ссылки <head> визитка
// меняет на сервере; на клиенте их же ставит applyPersonalSiteChrome (webapp/src/utils/domainChrome.ts).

/** Ссылки <head> визитки: только растр (вектора у знака нет), iOS — свой квадрат 180×180. */
export const PRACTICE_ICON_LINKS: readonly string[] = [
  '<link rel="icon" type="image/png" sizes="192x192" href="/favicon-personal-192.png" />',
  '<link rel="icon" type="image/png" sizes="96x96" href="/favicon-personal-96.png" />',
  '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon-personal.png" />',
];

/** Адреса иконок продукта на визитке → иконка визитки: /favicon.ico и
 *  /apple-touch-icon*.png браузер и робот просят без ссылки, прочие — по старой. */
export const PRACTICE_ICON_REDIRECTS: ReadonlyMap<string, string> = new Map([
  ['/favicon.ico', '/favicon-personal-96.png'],
  ['/favicon.svg', '/favicon-personal-192.png'],
  ['/favicon-96.png', '/favicon-personal-96.png'],
  ['/apple-touch-icon.png', '/apple-touch-icon-personal.png'],
  ['/apple-touch-icon-precomposed.png', '/apple-touch-icon-personal.png'],
]);

// Манифест продукта несёт его иконки: у визитки его нет, как и на клиенте.
const PRODUCT_ICON_LINK =
  /([ \t]*)<link rel="(?:icon|apple-touch-icon|manifest)"[^>]*>(\r?\n)?/g;

/** <head> визитки: на месте первой иконки продукта — иконки визитки, прочие и манифест убраны. */
export function withPracticeIcons(html: string): string {
  let placed = false;
  return html.replace(
    PRODUCT_ICON_LINK,
    (_tag, indent: string, newline: string | undefined) => {
      if (placed) return '';
      placed = true;
      return indent + PRACTICE_ICON_LINKS.join(`\n${indent}`) + (newline ?? '');
    },
  );
}
