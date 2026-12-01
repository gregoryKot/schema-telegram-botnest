import type { ClientConceptualization } from '@prisma/client';
import { assertWritable } from '../utils/crypto-record';
import { decryptConceptFields } from './concept-decrypt';

/** «Восстановить» снимок с нечитаемым полем — 409 unreadable_data: записали бы пустое поверх живого шифротекста. */
export function assertSnapshotReadable(
  existing: ClientConceptualization | null,
  savedAt: string | undefined,
) {
  if (!savedAt || !existing || !Array.isArray(existing.history)) return;
  const snap = (existing.history as Record<string, unknown>[]).find(
    (h) => h?.savedAt === savedAt,
  );
  if (!snap) return;
  const dec = decryptConceptFields(snap);
  assertWritable(dec, Object.keys(dec), `conceptSnapshot#${existing.id}`);
}
