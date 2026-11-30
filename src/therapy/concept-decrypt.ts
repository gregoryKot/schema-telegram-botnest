// Расшифровка полей концептуализации: нечитаемое поле — пусто + маркер.
import {
  decryptRecord,
  unreadableFields,
  type EncryptSchema,
} from '../utils/crypto';

export const CONCEPT_TEXT_FIELDS = [
  'earlyExperience',
  'unmetNeeds',
  'triggers',
  'copingStyles',
  'goals',
  'currentProblems',
  'modeTransitions',
] as const;

// JSON-массивы: метки схем/режимов, карта режимов (узлы и рёбра), связи
// режимов и схем — клинические данные, шифруются целиком. Новое поле такого
// рода = строка здесь (и в encryption-policy / rotate-encryption/targets).
// Колесо потребностей (needLinks) сюда не входит — concept-need-links.ts.
export const CONCEPT_JSON_ARRAY_FIELDS = [
  'schemaIds',
  'modeIds',
  'concernIds',
  'modeMapNodes',
  'modeMapEdges',
  'modeLinks',
  'schemaLinks',
] as const;

const CONCEPT_SCHEMA: EncryptSchema = {
  strings: [...CONCEPT_TEXT_FIELDS],
  jsonArrays: [...CONCEPT_JSON_ARRAY_FIELDS],
};

/**
 * Расшифровка полей. Не прочитавшееся поле — пусто ([] / null), шифротекст
 * наружу не идёт; факт виден в маркере `unreadableFields` (Symbol — переживает
 * `{...x}`, в JSON не попадает) и в `unreadable` ответа (conceptView).
 */
export function decryptConceptFields(
  row: Record<string, unknown>,
): Record<string, unknown> {
  const dec = decryptRecord({ ...row }, CONCEPT_SCHEMA);
  const bad = unreadableFields(dec);
  const result: Record<string, unknown> = {};
  for (const f of CONCEPT_TEXT_FIELDS) {
    result[f] = bad.includes(f) || row[f] == null ? null : dec[f];
  }
  // Легаси — массив, новое — шифротекст-строка; нет значения (старый снапшот) — [].
  for (const f of CONCEPT_JSON_ARRAY_FIELDS) {
    result[f] = dec[f] == null ? [] : dec[f];
  }
  // Маркер decryptRecord (Symbol-ключ) переносим на результат.
  for (const sym of Object.getOwnPropertySymbols(dec)) {
    (result as Record<symbol, unknown>)[sym] = (dec as Record<symbol, unknown>)[
      sym
    ];
  }
  return result;
}
