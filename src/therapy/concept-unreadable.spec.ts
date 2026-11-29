// Концептуализация под ключом, которым она сейчас не читается (аудит 11-29, В2):
// список уходит как [], и запись поверх стёрла бы живой шифротекст. Запись
// отказывает 409 { reason: 'unreadable_data' }, чтение помечает поле маркером.
import { Logger } from '@nestjs/common';
import { loadWithKeys } from '../test-support/load-with-keys';

// Без ключа tryDecrypt не отличает шифротекст от текста — грузим под ключом.
const { saveConceptVersioned, appendToConcept, decryptConceptFields, unread } =
  loadWithKeys({ key: 'cd'.repeat(32) }, () => ({
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    ...(require('./concept-save') as typeof import('./concept-save')),
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    ...(require('./concept-append') as typeof import('./concept-append')),
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    ...(require('./concept-store') as typeof import('./concept-store')),
    unread: // eslint-disable-next-line @typescript-eslint/no-require-imports
    (
      require('../utils/crypto-record') as typeof import('../utils/crypto-record')
    ).unreadableFields,
  }));

const KEY = { therapistId: 1n, clientId: 2n };
// Формат шифротекста (iv + tag + данные), но ни один ключ его не откроет.
const FOREIGN = Buffer.alloc(48, 7).toString('base64');
const UNWRITABLE = { response: { reason: 'unreadable_data' } };

function setup(fields: Record<string, unknown>) {
  const db = {
    row: {
      id: 1,
      ...KEY,
      schemaIds: [],
      modeIds: [],
      concernIds: [],
      modeMapNodes: [],
      modeMapEdges: [],
      modeLinks: [],
      schemaLinks: [],
      goals: null,
      history: [],
      updatedAt: new Date('2026-11-29T10:00:00.000Z'),
      ...fields,
    } as Record<string, unknown>,
  };
  const upsert = jest.fn(async ({ update }: { update: object }) => {
    db.row = { ...db.row, ...update };
    return db.row;
  });
  const prisma: any = {
    clientConceptualization: {
      findUnique: async () => ({ ...db.row }),
      upsert,
    },
  };
  prisma.$transaction = async (fn: (tx: unknown) => unknown) => fn(prisma);
  const relations: any = { assertHasClient: async () => undefined };
  return { prisma, relations, db, upsert };
}

describe('концептуализация: сбой расшифровки', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('чтение отличает «не расшифровалось» от «пусто»', () => {
    const bad = decryptConceptFields({ schemaLinks: FOREIGN, goals: FOREIGN });
    expect(bad.schemaLinks).toEqual([]);
    expect(unread(bad).sort()).toEqual(['goals', 'schemaLinks']);
    expect(unread(decryptConceptFields({ schemaLinks: [] }))).toEqual([]);
  });

  it('правка одной связи поверх нечитаемых связей — 409, шифротекст на месте', async () => {
    const { prisma, db, upsert } = setup({ schemaLinks: FOREIGN });
    const patch = { upsert: [{ schemaId: 'defectiveness', belief: 'b' }] };
    await expect(
      saveConceptVersioned(prisma, KEY, { schemaLinksPatch: patch }),
    ).rejects.toMatchObject(UNWRITABLE);
    expect(upsert).not.toHaveBeenCalled();
    expect(db.row.schemaLinks).toBe(FOREIGN);
  });

  it('нечитаемый текст не перезаписывается присланным', async () => {
    const { prisma, db, upsert } = setup({ goals: FOREIGN });
    await expect(
      saveConceptVersioned(prisma, KEY, { goals: 'новый текст' } as object),
    ).rejects.toMatchObject(UNWRITABLE);
    expect(upsert).not.toHaveBeenCalled();
    expect(db.row.goals).toBe(FOREIGN);
  });

  it('контроль: правка читаемого поля рядом с нечитаемым проходит и его не трогает', async () => {
    const { prisma, db, upsert } = setup({ schemaLinks: FOREIGN });
    await saveConceptVersioned(prisma, KEY, { goals: 'цель' } as object);
    expect(upsert).toHaveBeenCalledTimes(1);
    expect(db.row.schemaLinks).toBe(FOREIGN);
  });

  it('«дописать с холста» в нечитаемый список — 409, шифротекст на месте', async () => {
    const { prisma, relations, db, upsert } = setup({ modeIds: FOREIGN });
    await expect(
      appendToConcept({ prisma, relations }, KEY, {
        modeIds: ['vulnerable_child'],
      }),
    ).rejects.toMatchObject(UNWRITABLE);
    expect(upsert).not.toHaveBeenCalled();
    expect(db.row.modeIds).toBe(FOREIGN);
  });
});
