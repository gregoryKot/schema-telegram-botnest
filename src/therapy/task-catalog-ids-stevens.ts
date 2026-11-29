// id заданий справочника для DTO `catalogId` — копия ключей `shared/src/tasks/catalog/taskWhy*.ts` (parity.spec).
// Здесь — предел и id из книги Стивенса–Рёдигера; часть TASK_CATALOG_IDS (parity.spec сверяет с taskWhyStevens.ts).
export const TASK_CATALOG_ID_MAX = 80;
export const TASK_CATALOG_IDS_STEVENS: readonly string[] = [
  'список-стандартов',
  'моменты-отстранения',
  'мне-нужно-сохранять-контроль-потому-что',
  'противоположное-поведение',
  'интервью-отстраненного-самоутешителя',
  'договоренность-о-свободе-в-паре',
  'выгоды-сопротивления',
];
