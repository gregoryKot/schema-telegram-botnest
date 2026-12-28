// Значения токенов Книги для вкладки «Стиль» в /admin: тот же разбор CSS, что и у docs/STYLE.md.
// Модуль `virtual:style-book-values` собирается при сборке, поэтому CSS в бандл вторым экземпляром не едет.
import { readFileSync } from 'fs';
import { join } from 'path';
import { font } from './style-book-doc.mjs';
import { namedTokens, readTokens, resolve } from './style-book-values.mjs';

const ID = 'virtual:style-book-values';
const BOOK = 'shared/src/theme/style-book.json';

/** { токен: { light, dark, phone } }; dark и phone — null, когда своего значения нет. */
export function bookValues(root) {
  const book = JSON.parse(readFileSync(join(root, BOOK), 'utf8'));
  const tokens = readTokens(root);
  const roles = new Set(book.textRoles.map((r) => r.token));
  return Object.fromEntries(
    namedTokens(book).map((name) => {
      // Роль текста подписывается по неразвёрнутому значению (var(--font-…) → имя семейства), как в STYLE.md.
      if (roles.has(name)) {
        const phone = tokens.phone.get(name);
        return [name, { light: font(tokens.light.get(name)), dark: null, phone: phone ? font(phone) : null }];
      }
      const light = resolve(tokens, name) ?? null;
      const dark = resolve(tokens, name, 'dark') ?? null;
      return [name, { light, dark: dark === light ? null : dark, phone: tokens.phone.get(name) ?? null }];
    }),
  );
}

export function styleBookValuesPlugin(root = join(import.meta.dirname, '..')) {
  return {
    name: 'style-book-values',
    resolveId: (id) => (id === ID ? `\0${ID}` : null),
    load(id) {
      return id === `\0${ID}` ? `export default ${JSON.stringify(bookValues(root))};` : null;
    },
  };
}
