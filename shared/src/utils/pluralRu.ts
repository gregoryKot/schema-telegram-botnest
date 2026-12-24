// Русское склонение числительных (1 / 2–4 / 5+) — одна копия на сайт и shared.
// Бэк shared не импортирует: его копия — src/bot/plural.ts, паритет — webapp-тест.
export function pluralRu(
  n: number,
  one: string,
  few: string,
  many: string,
): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m100 >= 11 && m100 <= 14) return many;
  if (m10 === 1) return one;
  if (m10 >= 2 && m10 <= 4) return few;
  return many;
}
