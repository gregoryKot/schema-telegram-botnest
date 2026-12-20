// ЗЕРКАЛО shared/src/utils/crisisMarkers.ts: не править руками — node scripts/sync-crisis-markers.mjs
/* jscpd:ignore-start */
// Кризисная детекция (аудит 2026-07, правило №7 CLAUDE.md: свободный текст =
// кризисный путь). Работает ТОЛЬКО на клиенте, до шифрования и отправки:
// сервер расшифрованный текст не видит, карточка никуда ничего не передаёт.
// Полнота важнее точности: ложная карточка — это просто ненавязчивая ссылка
// на телефон доверия (дёшево), а пропуск реального кризисного текста —
// катастрофа. Паттерны сознательно расширяются, но остаются словарными
// («убить время», «умираю со смеху» — не должны срабатывать).
// Регистр и «ё/е» снимает общий нормализатор поиска — одна копия на продукт.
import { normalizeSearchText } from './searchNormalize';
import { CRISIS_PATTERNS, stripPunctuation } from './crisisPatterns';

export { CRISIS_PATTERNS } from './crisisPatterns';

// Латинские буквы, визуально неотличимые от кириллических (гомоглифы),
// которыми иногда «маскируют» кризисное слово (напр. «cуицид» с латинской c).
const LATIN_HOMOGLYPHS: Record<string, string> = {
  a: 'а',
  c: 'с',
  e: 'е',
  o: 'о',
  p: 'р',
  x: 'х',
  y: 'у',
  k: 'к',
  m: 'м',
  t: 'т',
  b: 'в',
  h: 'н',
};

/**
 * Заменяет латинские гомоглифы на кириллические аналоги. Применяется ОТДЕЛЬНО
 * от обычной нормализации: если гонять по ней и англоязычные паттерны
 * (self-harm), буквы e/a/h/m в английских словах превратятся в кириллицу и
 * сломают матч — поэтому detectCrisis проверяет оба варианта строки.
 */
function toHomoglyphNormalized(text: string): string {
  return text.replace(/[a-z]/g, (ch) => LATIN_HOMOGLYPHS[ch] ?? ch);
}

export function detectCrisis(text: string | null | undefined): boolean {
  if (!text) return false;
  const normalized = stripPunctuation(normalizeSearchText(text));
  const homoglyphNormalized = toHomoglyphNormalized(normalized);
  return CRISIS_PATTERNS.some(
    (re) => re.test(normalized) || re.test(homoglyphNormalized),
  );
}

/** Проверка сразу нескольких полей формы одной строкой. */
export function detectCrisisAny(
  ...texts: Array<string | null | undefined>
): boolean {
  return texts.some(detectCrisis);
}

/**
 * Линии телефона доверия — единая точка правды для карточки и ссылок.
 * Первая линия — взрослая (продукт 18+), она же основная, показывается
 * крупно. Остальные — с подписью аудитории, показываются мельче (см.
 * CrisisCard). Порядок значим: карточка рендерит линии в этом порядке.
 */
export interface CrisisHotline {
  display: string;
  tel: string;
  /** Кому эта линия, если аудитория ýже продукта (иначе не задаём). */
  audienceNote?: string;
}

export const CRISIS_HOTLINES: CrisisHotline[] = [
  // Единый общероссийский телефон доверия психологической помощи для
  // взрослых и детей — бесплатно, круглосуточно, анонимно.
  { display: '8-800-100-49-94', tel: 'tel:88001004994' },
  // Детский телефон доверия — аудитория по описанию оператора: дети,
  // подростки, родители. Продукт 18+, поэтому строка вторая и с подписью.
  {
    display: '8-800-2000-122',
    tel: 'tel:88002000122',
    audienceNote: 'детям, подросткам и родителям',
  },
];

/**
 * Алиасы первой (взрослой) линии — не ломать внешних потребителей разом.
 * Новый код внутри проекта использует CRISIS_HOTLINES напрямую.
 */
export const CRISIS_HOTLINE_DISPLAY = CRISIS_HOTLINES[0].display;
export const CRISIS_HOTLINE_TEL = CRISIS_HOTLINES[0].tel;

/* jscpd:ignore-end */
