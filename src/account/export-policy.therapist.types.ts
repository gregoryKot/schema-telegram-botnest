// Вынесено из export-policy.therapist.ts (правило №10).
import type { EncryptSchema } from '../utils/crypto';

export interface TherapistExportDecision {
  /** enc-поля модели, которые расшифровываются перед выдачей. */
  schema?: EncryptSchema;
  /** Колонки, которых нет в файле, и почему. */
  omit?: Record<string, string>;
  /** Концептуализация расшифровывается своим видом (conceptView). */
  concept?: true;
}
