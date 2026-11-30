// Хранение концептуализации клиента (ClientConceptualization): шифрование
// полей, расшифровка для ответа и запись со снимком истории. Один путь записи
// на «сохранить поля» (therapy-notes.service.ts) и «дописать с холста»
// (concept-append.ts): история и шифрование не разъезжаются.
import { Prisma, type ClientConceptualization } from '@prisma/client';
import {
  encrypt,
  encryptJson,
  decryptRecord,
  unreadableFields,
  type EncryptSchema,
} from '../utils/crypto';
import { assertWritable } from '../utils/crypto-record';
import { nextConceptHistory } from './concept-history';
import { readNeedLinks } from './concept-need-links';

const CONCEPT_TEXT_FIELDS = [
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
const CONCEPT_JSON_ARRAY_FIELDS = [
  'schemaIds',
  'modeIds',
  'concernIds',
  'modeMapNodes',
  'modeMapEdges',
  'modeLinks',
  'schemaLinks',
] as const;

/** Шифрует только пришедшие поля: undefined — «не трогать», в апдейт не идёт. */
export function encryptConceptFields(
  body: Record<string, unknown>,
): Record<string, string | null> {
  const result: Record<string, string | null> = {};
  for (const f of CONCEPT_TEXT_FIELDS) {
    if (body[f] !== undefined) result[f] = encrypt(body[f] as string | null);
  }
  for (const f of CONCEPT_JSON_ARRAY_FIELDS) {
    const v = body[f];
    if (Array.isArray(v)) result[f] = encryptJson(v) ?? JSON.stringify(v);
  }
  return result;
}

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

/** Ответ GET/POST/append/needs: расшифрованные поля, колесо потребностей, история. */
export function conceptView(row: ClientConceptualization, history: unknown) {
  const snaps = Array.isArray(history) ? history : [];
  return {
    ...row,
    ...decryptConceptFields(row),
    unreadable: unreadableFields(decryptConceptFields(row)),
    needLinks: readNeedLinks(row.needLinks),
    history: snaps.map((h: Record<string, unknown>) => ({
      ...h,
      ...decryptConceptFields(h),
    })),
  };
}

/**
 * Пишет уже зашифрованные поля `enc` в строку пары терапевт–клиент внутри
 * транзакции: снимок прежнего состояния в историю (окно склейки —
 * concept-history.ts, иначе автосохранение выжигает историю, #752; `restore` —
 * мимо окна), частичный апдейт (только поля из `enc`), создание строки.
 */
export async function writeConceptWithHistory(
  tx: Prisma.TransactionClient,
  key: { therapistId: bigint; clientId: bigint },
  existing: ClientConceptualization | null,
  enc: Record<string, string | null>,
  nowMs: number,
  restore = false,
) {
  // Нечитаемое поле ушло терапевту пустым — запись поверх стёрла бы шифротекст.
  if (existing) {
    assertWritable(
      decryptConceptFields(existing),
      Object.keys(enc),
      `clientConceptualization#${existing.id}`,
    );
  }
  const hist = nextConceptHistory(
    existing && Array.isArray(existing.history) ? existing.history : [],
    existing,
    nowMs,
    restore,
  );
  const row = await tx.clientConceptualization.upsert({
    where: { therapistId_clientId: key },
    create: {
      ...key,
      schemaIds: enc.schemaIds ?? [],
      modeIds: enc.modeIds ?? [],
      concernIds: enc.concernIds ?? [],
      earlyExperience: enc.earlyExperience ?? null,
      unmetNeeds: enc.unmetNeeds ?? null,
      triggers: enc.triggers ?? null,
      copingStyles: enc.copingStyles ?? null,
      goals: enc.goals ?? null,
      currentProblems: enc.currentProblems ?? null,
      modeTransitions: enc.modeTransitions ?? null,
      modeMapNodes: enc.modeMapNodes ?? [],
      modeMapEdges: enc.modeMapEdges ?? [],
      modeLinks: enc.modeLinks ?? [],
      schemaLinks: enc.schemaLinks ?? [],
      history: [],
    },
    update: { ...enc, history: hist as Prisma.InputJsonValue },
  });
  return { row, history: hist };
}
