/** Две цифры: 7 → «07». Для часов, минут, дня и месяца. */
export function pad(n: number): string {
  return String(n).padStart(2, '0');
}
