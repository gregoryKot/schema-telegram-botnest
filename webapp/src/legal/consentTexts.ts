import { formatDateString } from '../../../shared/src/utils/calendarDate';
/** «Редакция от …» из даты `YYYY-MM-DD` (полночь UTC, №25). */
export const editionLabel = (iso: string): string => formatDateString(iso, { day: 'numeric', month: 'long', year: 'numeric' });

// Срок хранения данных формы записи: одна строка на Политику (гл. 6) и согласие на запись (/booking/consent).
export const BOOKING_RETENTION =
  'Обезличиваются через 12 месяцев после даты консультации или подачи заявки, если консультации не было: имя, контакт и текст запроса стираются автоматически, остаётся обезличенная запись о самом факте обращения. Раньше срока – по обращению субъекта данных';
