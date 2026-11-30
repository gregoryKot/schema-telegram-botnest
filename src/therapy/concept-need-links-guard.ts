// Колесо потребностей и нечитаемый шифротекст: пометка для ответа и отказ записи (409).
import { decryptRecord, guardOverwrite } from '../utils/crypto-record';
import { unreadableFields } from '../utils/crypto';

const NEED_LINKS_SCHEMA = {
  jsonArrays: ['needLinks'],
  model: 'ClientConceptualization',
};

/** Колесо в строке не расшифровалось: в ответе оно пустое, но это «не прочиталось». */
export const needLinksUnreadable = (row: { needLinks?: unknown }): boolean =>
  unreadableFields(
    decryptRecord({ needLinks: row.needLinks }, NEED_LINKS_SCHEMA),
  ).length > 0;

/** Запись колеса поверх нечитаемого шифротекста — 409 (assertWritable, как у полей). */
export function assertNeedLinksWritable(row: {
  id: number;
  needLinks: unknown;
}) {
  guardOverwrite(
    { needLinks: row.needLinks },
    NEED_LINKS_SCHEMA,
    { needLinks: true },
    `clientConceptualization#${row.id}.needLinks`,
  );
}
