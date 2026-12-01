export const DAYS = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];

/** «вт, 09:00 МСК» из момента UTC: МСК = UTC+3 круглый год. */
export function formatNextPost(iso: string): string {
  const msk = new Date(new Date(iso).getTime() + 3 * 3_600_000);
  const day = DAYS[((msk.getUTCDay() + 6) % 7)];
  return `${day}, ${msk.toISOString().slice(11, 16)} МСК`;
}
