// Дневник лежит в базе шифротекстом: смотрим сохранённую строку с настоящим
// ключом. Поиск слова `encrypt` по исходнику пропущенное поле не замечает.
import { loadWithKeys } from '../test-support/load-with-keys';
import {
  createFakeTable,
  createFakeTransaction,
  type Row,
} from '../test-support/fake-prisma.spec-helper';
import { FIELD_POLICY } from '../utils/encryption-policy';

/* eslint-disable @typescript-eslint/no-require-imports */
const { crypto, diary } = loadWithKeys({ key: 'd7'.repeat(32) }, () => ({
  crypto: require('../utils/crypto') as typeof import('../utils/crypto'),
  diary: require('./diary.service') as typeof import('./diary.service'),
}));
/* eslint-enable @typescript-eslint/no-require-imports */

const USER = 7n;
const DAY = '2026-01-01';

function setup() {
  const prisma: Record<string, unknown> = {};
  const schema = createFakeTable();
  const mode = createFakeTable();
  const gratitude = createFakeTable();
  Object.assign(prisma, {
    schemaDiaryEntry: schema,
    modeDiaryEntry: mode,
    gratitudeDiaryEntry: gratitude,
    $transaction: createFakeTransaction(prisma),
  });
  const service = new diary.DiaryService(prisma as never);
  return { service, schema, mode, gratitude };
}

/** Enc-поля модели, которые в строке лежат не под ключом (должно быть пусто). */
function exposed(model: keyof typeof FIELD_POLICY, row: Row): string[] {
  const fields = Object.entries(FIELD_POLICY[model])
    .filter(([, policy]) => 'enc' in policy)
    .map(([field]) => field);
  expect(fields.length).toBeGreaterThan(0);
  return fields.filter((f) => !crypto.tryDecrypt(row[f] as string).ok);
}

describe('DiaryService: в базу уходит только шифротекст', () => {
  it('дневник схем', async () => {
    const { service, schema } = setup();
    await service.createSchemaDiaryEntry(USER, {
      trigger: 'a',
      emotions: [{ id: 'fear', intensity: 3 }],
      thoughts: 'b',
      bodyFeelings: 'c',
      actualBehavior: 'd',
      schemaIds: ['abandonment'],
      schemaOrigin: 'e',
      healthyView: 'f',
      realProblems: 'g',
      excessiveReactions: 'h',
      healthyBehavior: 'i',
    });
    expect(exposed('SchemaDiaryEntry', schema._rows[0])).toEqual([]);
  });

  it('дневник режимов', async () => {
    const { service, mode } = setup();
    await service.createModeDiaryEntry(USER, {
      modeId: 'vulnerable_child',
      situation: 'a',
      thoughts: 'b',
      feelings: 'c',
      bodyFeelings: 'd',
      actions: 'e',
      actualNeed: 'f',
      childhoodMemories: 'g',
      healthyResponse: 'h',
    });
    expect(exposed('ModeDiaryEntry', mode._rows[0])).toEqual([]);
  });

  // Две ветки сохранения дня (без `base` и со слиянием), в каждой create и update.
  it.each([
    ['замена', undefined],
    ['слияние', [] as string[]],
  ])('благодарность, %s: новый день и перезапись', async (_, base) => {
    const { service, gratitude } = setup();
    for (const items of [['a'], ['a', 'b']]) {
      await service.upsertGratitudeDiaryEntry(USER, DAY, items, base);
      expect(gratitude._rows).toHaveLength(1);
      expect(exposed('GratitudeDiaryEntry', gratitude._rows[0])).toEqual([]);
    }
  });
});
