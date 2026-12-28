// Токены-исключения шрифта (--type-mini и др.) законны только там, где их называет Книга стиля.
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { inPlace } from './style-book-scope-rules.mjs';

const BOOK = join(import.meta.dirname, '..', 'shared', 'src', 'theme', 'style-book.json');
// Без Книги исключений нет: гейт строже, а не слепее.
const book = existsSync(BOOK) ? JSON.parse(readFileSync(BOOK, 'utf8')) : { textRoles: [], exceptions: [] };

/** `value` — роль-исключение, и (file, text) есть среди places её исключения. */
export function bookRole(value, file, text) {
  const token = value.match(/^var\(\s*(--type-[\w-]+)\s*\)$/)?.[1];
  const code = book.textRoles.find((r) => r.token === token)?.exception;
  return inPlace(book.exceptions.find((e) => e.code === code)?.places ?? [], file, text);
}
