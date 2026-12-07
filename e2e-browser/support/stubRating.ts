// POST /api/rating стаба — форма src/api/tracker.controller.ts saveRating: день
// не сегодняшний → allDone false; все пять оценок сегодня → серия как у
// GET /api/streak (bot.activity-streak.ts getStreakData). Активные дни стаба —
// дни с оценками. Сверка — test/browser-stub-contract.e2e-spec.ts.
import { STUB_NEEDS } from './stubFixtures';
import { stubNow } from './stubClock';

/** День устройства `back` дней назад, YYYY-MM-DD (shared/ — ESM, сверке в jest недоступен). */
export function dayBack(back: number): string {
  const d = stubNow();
  d.setDate(d.getDate() - back);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export type RatingBody = { needId: string; value: number; date?: string };

/** День `YYYY-MM-DD` со сдвигом на `delta` суток (полночь UTC, правило №25). */
const shift = (day: string, delta: number) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
};

/** Серия по дням с оценками — то же правило, что у сервера. */
export function stubStreak(dates: ReadonlySet<string>, today: string) {
  let current = 0;
  for (let d = dates.has(today) ? today : shift(today, -1); dates.has(d);)
    [current, d] = [current + 1, shift(d, -1)];
  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of [...dates].sort()) {
    run = prev !== null && shift(prev, 1) === d ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  const [y, m, d] = today.split('-').map(Number);
  const dow = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; // 0 — понедельник
  return {
    currentStreak: current,
    longestStreak: Math.max(longest, current),
    totalDays: dates.size,
    todayDone: dates.has(today),
    weekDots: Array.from(
      { length: 7 },
      (_, i) => i <= dow && dates.has(shift(today, i - dow)),
    ),
  };
}

/** Сохраняет оценку в `ratingsByDay` и отвечает телом сервера. */
export function ratingReply(
  ratingsByDay: Map<string, Record<string, number>>,
  body: RatingBody,
) {
  const today = dayBack(0);
  const date = body.date ?? today;
  const day = { ...ratingsByDay.get(date), [body.needId]: body.value };
  ratingsByDay.set(date, day);
  if (date !== today || Object.keys(day).length < STUB_NEEDS.length)
    return { ok: true, allDone: false };
  const active = [...ratingsByDay].filter(([, r]) => Object.keys(r).length);
  const streak = stubStreak(new Set(active.map(([d]) => d)), today);
  return { ok: true, allDone: true, streak };
}
