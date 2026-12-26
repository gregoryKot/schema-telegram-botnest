import { plural } from '../bot/plural';

// Блок «Печатные листы» для /stats (правило №8): событие sheet_download —
// упражнение или дневник скачали листом PDF. Чистый форматтер.
export interface SheetMetrics {
  /** Скачали за 30 дней: пустые бланки и листы с ответами. */
  blank30: number;
  filled30: number;
  /** Из них терапевт — для клиента (строка задания или выбор задания). */
  forClient30: number;
}

export function formatSheetMetrics(m: SheetMetrics): string {
  const lines = ['🖨 <b>Печатные листы</b>'];
  const total = m.blank30 + m.filled30;
  if (total === 0) {
    lines.push('За последний месяц упражнения в PDF никто не скачивал.');
    return lines.join('\n');
  }
  lines.push(
    `За последний месяц скачали ${total} ${plural(total, 'лист', 'листа', 'листов')}: ` +
      `пустых ${m.blank30}, с ответами ${m.filled30}.`,
  );
  if (m.forClient30 > 0)
    lines.push(`Из карточки задания: ${m.forClient30}.`);
  return lines.join('\n');
}
