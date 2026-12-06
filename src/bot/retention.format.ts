// Чистый форматтер retention-блока /stats + его типы. Вынесено из
// bot.analytics.service.ts (правило №10, конвенция *.format.ts). Покрыто
// тестом bot.analytics.retention.spec.ts.

export interface RetentionPoint {
  cohort: number;
  retained: number;
}
export interface RetentionStats {
  d1: RetentionPoint;
  d7: RetentionPoint;
  d30: RetentionPoint;
  funnel: { registered30: number; consented30: number; filledOnce30: number };
  /** Заходившие за 30 дней; из них ни разу не открывали сайт — только бот. */
  channels30: { active: number; onlyBot: number };
}

/** Блок для /stats — чистая функция, покрыта тестом. */
export function formatRetentionBlock(s: RetentionStats): string {
  const pct = (p: RetentionPoint) =>
    p.cohort === 0
      ? '—'
      : `${Math.round((p.retained / p.cohort) * 100)}% (${p.retained}/${p.cohort})`;
  const f = s.funnel;
  const fp = (n: number) =>
    f.registered30 === 0 ? '' : ` (${Math.round((n / f.registered30) * 100)}%)`;
  return [
    `📉 <b>Возвращаются ли новенькие</b>`,
    `(заходят ли снова на 1-й, 7-й и 30-й день после первого раза)`,
    `D1: ${pct(s.d1)} · D7: ${pct(s.d7)} · D30: ${pct(s.d30)}`,
    '',
    `🚪 <b>Первые шаги новичка</b> (кто дошёл до какого шага за месяц)`,
    `Регистрация: ${f.registered30}`,
    `→ Приняли согласие: ${f.consented30}${fp(f.consented30)}`,
    `→ Заполнили трекер хоть раз: ${f.filledOnce30}${fp(f.filledOnce30)}`,
    '',
    formatChannelsLine(s.channels30),
  ].join('\n');
}

/** Сколько людей за месяц пользуются только ботом, не открывая сайт. */
export function formatChannelsLine(c: RetentionStats['channels30']): string {
  const share =
    c.active === 0 ? '' : ` (${Math.round((c.onlyBot / c.active) * 100)}%)`;
  return `🤖 Заходили за месяц: ${c.active}, из них только через бота: ${c.onlyBot}${share}`;
}
