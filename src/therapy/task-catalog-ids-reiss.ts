// id заданий справочника из книги Райс–Фогель; копия ключей `shared/src/tasks/catalog/taskWhyReiss.ts` (parity.spec).
import { TASK_CATALOG_IDS_STEVENS as STEVENS } from './task-catalog-ids-stevens';

export { TASK_CATALOG_ID_MAX } from './task-catalog-ids-stevens';
export const TASK_CATALOG_IDS_STEVENS: readonly string[] = [
  ...STEVENS,
  'два-листа-страхи-и-признаки-режима',
  'когда-стена-помогала',
];
