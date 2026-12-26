/** Длинный раздел «Кратко»: первые `shown` пунктов на виду, хвост — под раскрывашку; прятать один-два пункта незачем. */
export const splitShown = <T>(items: T[], shown: number): [T[], T[]] =>
  (items.length <= shown + 2 ? [items, []] : [items.slice(0, shown), items.slice(shown)]);
