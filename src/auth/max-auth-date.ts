// Разбор auth_date из initData MAX: формат, единицы, границы.
const AUTH_DATE_RE = /^\d{1,15}$/;
const FUTURE_SKEW_S = 60; // допуск на рассинхрон часов
// Единицы auth_date у MAX не подтверждены записанной строкой: определяем по
// величине (секунды ~1e9–1e10, мс ~1e12–1e13), остальное — отказ.
export function parseAuthDateSeconds(raw: string): number {
  if (!AUTH_DATE_RE.test(raw)) throw new Error('Invalid auth_date in initData');
  const n = Number(raw);
  if (n >= 1e9 && n < 1e10) return n;
  if (n >= 1e12 && n < 1e13) return Math.floor(n / 1000);
  throw new Error('Invalid auth_date in initData');
}

// Сообщение 'init data expired' — от него зависит classifyInitDataFailure
// (просрочка не будит админа). Нет поля — просрочено, остальное — закрытый отказ.
export function assertAuthDateFresh(
  raw: string | undefined,
  nowS: number,
  expiresIn: number,
): void {
  const authDate = raw === undefined ? 0 : parseAuthDateSeconds(raw);
  if (authDate > nowS + FUTURE_SKEW_S) {
    throw new Error('Invalid auth_date in initData');
  }
  if (nowS - authDate > expiresIn) throw new Error('init data expired');
}
