// Реестр выгрузки для моделей, где человек — ТЕРАПЕВТ (ключ therapistId):
// его рабочие таблицы (заметки, план, путь, карты, концептуализации). Пара к
// EXPORT_POLICY (userId) и CLIENT_EXPORT_POLICY (clientId): без неё выгрузка
// терапевта молчала о всём, что он вёл (аудит 11-29, О5). Это его собственный
// труд, поэтому отдаётся целиком, расшифрованным; секрет входа (`code`) — нет.
// Каждая модель с therapistId обязана быть здесь (export-policy.therapist.spec.ts).
import type { EncryptSchema } from '../utils/crypto';
import { FIELD_POLICY } from '../utils/encryption-policy';
import { MODE_MAP_SCHEMA } from '../therapy/client-mode-map';

export interface TherapistExportDecision {
  /** enc-поля модели, которые расшифровываются перед выдачей. */
  schema?: EncryptSchema;
  /** Колонки, которых нет в файле, и почему. */
  omit?: Record<string, string>;
  /** Концептуализация расшифровывается своим видом (conceptView). */
  concept?: true;
}

export const THERAPIST_EXPORT_POLICY: Record<string, TherapistExportDecision> =
  {
    TherapyRelation: {
      schema: {
        strings: ['clientAlias', 'virtualClientName', 'therapistMemo'],
      },
      omit: {
        code: 'одноразовый код приглашения — секрет входа в связь, как токены входа',
      },
    },
    TherapistNote: { schema: { strings: ['text'], jsonArrays: ['work'] } },
    TherapyPlanItem: { schema: { strings: ['text'] } },
    // Фазы пути (TherapyPathPhase) лежат внутри строки пути, поле `phases`.
    TherapyPath: {},
    GuideMark: { schema: { strings: ['note', 'snapshot'] } },
    ClientConceptualization: { concept: true },
    TherapistCustomMode: { schema: { strings: ['name'] } },
    ModeMap: { schema: MODE_MAP_SCHEMA },
  };

export const THERAPY_PATH_PHASE_SCHEMA: EncryptSchema = {
  strings: ['name', 'goal', 'note'],
};

/** enc-поля реестра шифрования, не вошедшие в schema выгрузки (для гейта). */
export function undeclaredEncFields(): string[] {
  const broken: string[] = [];
  const check = (model: string, schema: EncryptSchema | undefined) => {
    const declared = new Set([
      ...(schema?.strings ?? []),
      ...(schema?.jsonArrays ?? []),
    ]);
    for (const [f, p] of Object.entries(FIELD_POLICY[model] ?? {}))
      if ('enc' in p && !declared.has(f)) broken.push(`${model}.${f}`);
  };
  for (const [model, d] of Object.entries(THERAPIST_EXPORT_POLICY))
    if (!d.concept) check(model, d.schema);
  check('TherapyPathPhase', THERAPY_PATH_PHASE_SCHEMA);
  return broken;
}
