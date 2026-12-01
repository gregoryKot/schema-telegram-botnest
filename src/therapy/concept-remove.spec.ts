// Баг с прода: запись, добавленную из справочника, нельзя было убрать там же.
// «Добавил в справочнике → убрал в справочнике → её нет в концептуализации»:
// фейковая Prisma под настоящим ключом шифрования, чтение — getConceptualization.
import { TherapyRelationsService } from './therapy-relations.service';
import { Rel, makeRelationPrismaMock } from './therapy.test-helpers';
import { loadWithKeys } from '../test-support/load-with-keys';

const { appendToConcept, removeFromConcept, TherapyNotesService } =
  loadWithKeys({ key: 'cd'.repeat(32) }, () => ({
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    ...(require('./concept-append') as typeof import('./concept-append')),
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    ...(require('./concept-remove') as typeof import('./concept-remove')),
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    ...(require('./therapy-notes.service') as typeof import('./therapy-notes.service')),
  }));
import { mergeConceptRemove } from './concept-remove';

const T1 = 100n;
const T2 = 200n;
const CLIENT = 555n;
const rel: Rel = {
  id: 1,
  therapistId: T1,
  clientId: CLIENT,
  status: 'active',
  code: 'AAA111',
};
type Row = Record<string, unknown>;

function setup() {
  const concept: { row: Row | null } = { row: null };
  const upsert = jest.fn(
    async ({ create, update }: { create: Row; update: Row }) => {
      concept.row = concept.row ? { ...concept.row, ...update } : { ...create };
      return concept.row;
    },
  );
  const prisma: Row = {
    ...makeRelationPrismaMock([{ ...rel }]),
    clientConceptualization: {
      findUnique: jest.fn(async () => concept.row),
      upsert,
    },
  };
  prisma.$transaction = jest.fn(async (fn: (tx: Row) => unknown) => fn(prisma));
  const relations = new TherapyRelationsService(prisma as never, {} as never);
  const notes = new TherapyNotesService(prisma as never, relations);
  const deps = { prisma: prisma as never, relations };
  const key = (tid = T1) => ({ therapistId: tid, clientId: CLIENT });
  return {
    notes,
    upsert,
    append: (b: object) => appendToConcept(deps, key(), b),
    remove: (b: object, tid = T1) => removeFromConcept(deps, key(tid), b),
  };
}

describe('mergeConceptRemove', () => {
  const cur = {
    modeIds: ['a', 'b'],
    schemaIds: ['s'],
    concernIds: ['depression'],
    modeLinks: [],
    schemaLinks: [],
  };
  it('снимает только названные id, патч — только изменившиеся списки', () => {
    expect(
      mergeConceptRemove(cur, { modeIds: ['b'], schemaIds: ['x'] }),
    ).toEqual({ modeIds: ['a'] });
  });
  it('снимать нечего — пустой патч', () => {
    expect(mergeConceptRemove(cur, {})).toEqual({});
  });
});

describe('removeFromConcept', () => {
  it('добавил запрос → убрал → getConceptualization его не находит, снимок в истории', async () => {
    const { notes, append, remove } = setup();
    await append({ concernIds: ['depression'], modeIds: ['vulnerable_child'] });
    const res = await remove({ concernIds: ['depression'] });
    const got = await notes.getConceptualization(T1, CLIENT);
    expect(got!.concernIds).toEqual([]);
    expect(got!.modeIds).toEqual(['vulnerable_child']);
    expect(res!.history.at(-1)!.concernIds).toEqual(['depression']);
  });

  it('снимать нечего — ни записи, ни снимка', async () => {
    const { upsert, append, remove } = setup();
    await append({ modeIds: ['vulnerable_child'] });
    upsert.mockClear();
    const res = await remove({ modeIds: ['angry_child'] });
    expect(upsert).not.toHaveBeenCalled();
    expect(res!.modeIds).toEqual(['vulnerable_child']);
    expect(res!.history).toEqual([]);
  });

  it('чужой терапевт — отказ, концептуализация не тронута', async () => {
    const { notes, upsert, append, remove } = setup();
    await append({ concernIds: ['depression'] });
    upsert.mockClear();
    await expect(remove({ concernIds: ['depression'] }, T2)).rejects.toThrow();
    expect(upsert).not.toHaveBeenCalled();
    expect((await notes.getConceptualization(T1, CLIENT))!.concernIds).toEqual([
      'depression',
    ]);
  });
});
