// Область гейта check-style-book: что вне Книги стиля и что гасят исключения самой Книги.
import { splitSelectorList } from './css-rules-parse.mjs';

export const EXCLUDED = [
  /(^|\/)plaque[\w-]*\.css$/, // визитка kotlarewski.gr: свой стиль
  /^webapp\/src\/pages\/landing\/(Plaque\w*|plaqueRows|BookingForm|BookingEntry)\.tsx?$/, // визитка
  /^webapp\/src\/pages\/links\//, // страница ссылок визитки
  /^webapp\/src\/pages\/(LandingPage|ReviewsPage)\.tsx$/, // главная и отзывы визитки
  /^shared\/src\/share\/(cards|kit)\//, // картинки «Поделиться»: рисование на canvas; кнопки и хуки рядом — в гейте
  /^webapp\/src\/worksheets\/pdf\//, // PDF рисуется вне CSS
  /(\.(test|spec|test-helpers)\.[jt]sx?|\.d\.ts)$/, // тесты и декларации
  /(^|\/)test-support\//, // код тестов
];
export const isExcluded = (file) => EXCLUDED.some((re) => re.test(file));

/** Правило визитки в общем файле: каждый селектор списка — про .pq-*. */
export const isPlaqueRule = (selector) => splitSelectorList(selector).every((s) => /\.pq-/.test(s));

export const CATEGORIES = ['color', 'ds', 'hue', 'radius', 'shadow', 'spacing', 'width'];

// Категория исключения Книги → категории гейта.
const CATEGORY_MAP = {
  радиус: ['radius'],
  цвет: ['color', 'hue'],
  геометрия: ['radius', 'shadow', 'spacing', 'width'],
  'своя среда': CATEGORIES,
  'кегль и отступы': ['spacing'],
  кегль: [], // роли текста держит check-type-roles
};

export const bookPlaces = (book) =>
  book.exceptions.flatMap((e) => {
    const categories = CATEGORY_MAP[e.category];
    if (!categories) throw new Error(`Книга стиля: ${e.code} — неизвестная категория «${e.category}»`);
    return (e.places ?? []).map((p) => ({ ...p, categories }));
  });

/** Есть ли в тексте имя целым словом: `--sheet` не находится в `--sheet-hover`. */
export function wordIn(text, word) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const head = /^[\w-]/.test(word) ? '(?<![\\w-])' : '';
  return new RegExp(`${head}${escaped}(?![\\w-])`).test(text);
}

export const inPlace = (places, file, text) => places.some((p) => p.file === file && wordIn(text, p.selector));

export const isExempt = (places, file, category, text) =>
  inPlace(places.filter((p) => p.categories.includes(category)), file, text);

export const isGuideZone = (zones, file) =>
  zones.some((z) => (z.endsWith('/') ? file.startsWith(z) : file === z));
