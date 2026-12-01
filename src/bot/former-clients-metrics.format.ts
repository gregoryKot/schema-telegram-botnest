// Блок «Бывшие клиенты терапевта» для /stats (правило №8). Чистый форматтер, покрыт тестом, включая пустую БД.
import type { FormerClientsMetrics } from './former-clients-metrics.types';

/** Текстовый блок для /stats. Чистая функция. */
export function formatFormerClientsMetrics(m: FormerClientsMetrics): string {
  const lines = ['🗂 <b>Бывшие клиенты терапевта</b> (за месяц)'];
  if (m.open30 === 0) {
    lines.push(
      'Пока никто из терапевтов не открывал записи о клиентах, которые ушли.',
    );
    return lines.join('\n');
  }
  lines.push(
    `Открывали записи об ушедших клиентах ${m.open30} раз, терапевтов: ${m.therapists30}`,
  );
  return lines.join('\n');
}
