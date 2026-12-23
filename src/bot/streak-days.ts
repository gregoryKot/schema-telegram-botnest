// Счёт серии по набору дней `YYYY-MM-DD` — без базы.

/** День `YYYY-MM-DD` со сдвигом на `delta` суток (календарный день — полночь UTC, правило №25). */
export function shiftDay(day: string, delta: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
}

/** Текущая серия: дни подряд по `today`; сегодня без записей серию не рвёт. */
export function currentStreak(
  dates: ReadonlySet<string>,
  today: string,
): number {
  let day = dates.has(today) ? today : shiftDay(today, -1);
  let count = 0;
  while (dates.has(day)) {
    count++;
    day = shiftDay(day, -1);
  }
  return count;
}

/** Самая длинная серия за всю историю. */
export function longestStreak(dates: ReadonlySet<string>): number {
  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const day of [...dates].sort()) {
    run = prev !== null && shiftDay(prev, 1) === day ? run + 1 : 1;
    if (run > longest) longest = run;
    prev = day;
  }
  return longest;
}
