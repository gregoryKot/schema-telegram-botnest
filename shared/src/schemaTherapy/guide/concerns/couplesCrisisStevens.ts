export { couplesRafaeliCrisis } from './couplesRafaeli';

/** Измена в паре: дополнение из Стивенс–Рёдигер, гл. 15 (карта, пачка 11). Вставка после пунктов о видах измены. */
const betrayalDefinition: string =
  'Что для каждого измена [Стивенс-Рёдигер, гл. 15]. Определения разные: долгие разговоры с близким другом, эмоциональная близость на стороне, порно, секс-услуги, случайная ночь. Перед работой с изменой попросить обоих назвать своё и сверить границы.';

export const withDefinition = (comorbidity: string[]): string[] => [
  ...comorbidity.slice(0, 2),
  betrayalDefinition,
  ...comorbidity.slice(2),
];
