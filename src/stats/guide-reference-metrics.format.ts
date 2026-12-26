// Блок «Справочник терапевта» для /stats (№8: событие, которого нет в отчёте, невидимо): простым языком, нулевые части не печатаются.
import type { GuideReferenceMetrics } from './guide-reference-metrics.types';

const SHEETS: [keyof GuideReferenceMetrics, string][] = [
  ['modes30', 'режимы'],
  ['schemas30', 'схемы'],
  ['needs30', 'потребности'],
  ['techniques30', 'техники'],
  ['notes30', '«Для терапевта»'],
  ['concerns30', 'диагнозы и темы'],
  ['phases30', 'путь терапии'],
  ['prep30', 'из них с плиток «Перед сессией»'],
];

/** Текстовый блок для /stats. Чистая функция. */
export function formatGuideReferenceMetrics(m: GuideReferenceMetrics): string {
  const lines = ['📖 <b>Справочник терапевта</b> (за месяц)'];
  if (m.opens30 === 0) {
    lines.push('Пока никто из терапевтов не открывал справочник в меню.');
    return lines.join('\n');
  }
  lines.push(`Открывали ${m.opens30} раз, терапевтов: ${m.therapists30}`);
  const sheets = SHEETS.filter(([k]) => m[k] > 0).map(
    ([k, label]) => `${label}: ${m[k]}`,
  );
  lines.push(
    sheets.length > 0
      ? `Читали оттуда — ${sheets.join(', ')}`
      : 'Ни одного листа оттуда пока не открывали',
  );
  if (m.tables30 > 0) lines.push(`Общую таблицу схем открывали: ${m.tables30}`);
  return lines.join('\n');
}
