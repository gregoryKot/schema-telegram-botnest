// Оттенки бумаги — словарь языка бумаги (entityLook.ts); имена и опоры — docs/design/APP_2026-11.md.
/** Бумага: допустимые оттенки (--h). Светлота и насыщенность листа «Справочника» у каждого свои — paperSheet.ts.
 *  Основные — шаг ~45°; промежуточные (олива, мята, лагуна…) — для длинных вкладок, где каждому листу нужен свой оттенок. */
export const PAPER_HUE = {
  rose: 4,
  clay: 40,
  peach: 56,
  sand: 70,
  straw: 90,
  olive: 108,
  fern: 128,
  sage: 155,
  moss: 163,
  mint: 178,
  teal: 200,
  lagoon: 224,
  sky: 266,
  iris: 278,
  lilac: 294,
  plum: 326,
  mauve: 342,
  berry: 357,
} as const;
export type PaperHue = (typeof PAPER_HUE)[keyof typeof PAPER_HUE];
