// Что показывает вкладка «Стиль»: имена — из style-book.json, значения — из CSS (virtual:style-book-values).
import values from 'virtual:style-book-values';
import * as book from '../../../../../shared/src/theme/style-book.json';

// Пространством имён, а не default: разделы Книги, которых вкладка не показывает, в бандл не едут.
export { book };
export type Book = typeof book;
export type BookElement = Book['elements'][number];

export const light = (token: string) => values[token]?.light ?? '—';
export const phone = (token: string) => values[token]?.phone ?? null;
/** Значение в теме; dark без своего значения повторяет светлое и помечен own: false. */
export function inTheme(token: string, theme: 'light' | 'dark') {
  const own = theme === 'dark' ? (values[token]?.dark ?? null) : null;
  return { value: own ?? light(token), own: theme === 'light' || own !== null };
}
/** Длинную смесь подписью не показать (цвет виден квадратом); пробел после запятой — чтобы число не рвалось. */
export const colorText = (value: string) => (value.length > 40 ? 'смесь' : value.replace(/,\s*/g, ', '));

/** Первое имя из стека шрифтов: 'Geologica', 'Onest', … → Geologica. */
export const familyName = (stack: string) => stack.split(',')[0].replace(/['"]/g, '');

/** Длинную строку Книги (состояния) — списком по фразам, а не полотном. */
export const sentences = (text: string) => text.split(/(?<=\.)\s+/);

const STATE_NAMES: Record<string, string> = { Д: 'действие', В: 'ввод', К: 'контейнер' };
export const stateName = (code: string) => STATE_NAMES[code] ?? code;
