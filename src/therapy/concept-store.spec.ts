// Нечитаемое поле концептуализации: чтение помечает его (не [] и не шифротекст),
// запись поверх отклоняется 409, исходный шифротекст в «БД» остаётся.
import { loadWithKeys } from '../test-support/load-with-keys';

// Без ключа encrypt() — identity и «нечитаемое» не воспроизвести: модули
// грузятся одной свежей копией под ключом.
const m = loadWithKeys({ key: 'cd'.repeat(32) }, () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ...(require('./concept-save') as typeof import('./concept-save')),
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ...(require('./concept-append') as typeof import('./concept-append')),
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ...(require('./concept-store') as typeof import('./concept-store')),
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ...(require('../utils/crypto') as typeof import('../utils/crypto')),
}));
const {
  saveConceptVersioned,
  appendToConcept,
  decryptConceptFields,
  conceptView,
  unreadableFields,
} = m;

const KEY = { therapistId: 1n, clientId: 2n };
const BROKEN = Buffer.alloc(60, 7).toString('base64');

function makePrisma() {
  const db: { row: any; at: number } = { row: null, at: Date.now() };
  const prisma: any = {
    clientConceptualization: {
      findUnique: jest.fn(async () => (db.row ? { ...db.row } : null)),
      upsert: jest.fn(async ({ create, update }: any) => {
        const updatedAt = new Date((db.at += 1000));
        db.row = db.row
          ? { ...db.row, ...update, updatedAt }
          : { id: 1, ...create, updatedAt };
        return { ...db.row };
      }),
    },
    $transaction: jest.fn(async (fn: any) => fn(prisma)),
  };
  return { prisma, db };
}

describe('decryptConceptFields — сбой расшифровки', () => {
  it('битый шифротекст: маркер, пусто вместо [] и шифротекста, читаемое цело', () => {
    const out = decryptConceptFields({
      goals: BROKEN,
      earlyExperience: null,
      schemaLinks: BROKEN,
      modeLinks: [],
    });
    expect(out.goals).toBeNull();
    expect(out.schemaLinks).toEqual([]);
    expect(unreadableFields(out).sort()).toEqual(['goals', 'schemaLinks']);
    expect(unreadableFields(decryptConceptFields({ modeLinks: [] }))).toEqual(
      [],
    );
  });

  it('conceptView отдаёт список нечитаемых и не отдаёт шифротекст', () => {
    const v = conceptView(
      { id: 1, goals: BROKEN, history: [] } as any,
      [],
    ) as any;
    expect(v.unreadable).toEqual(['goals']);
    expect(JSON.stringify(v)).not.toContain(BROKEN);
  });
});

describe('запись поверх нечитаемого', () => {
  async function seeded() {
    const h = makePrisma();
    await saveConceptVersioned(h.prisma, KEY, {
      baseVersion: null,
      goals: 'опора',
      schemaLinks: [{ schemaId: 'abandonment' }],
    });
    h.db.row.schemaLinks = BROKEN; // сбой расшифровки
    return h;
  }

  it('правка другой связи → 409, шифротекст на месте', async () => {
    const { prisma, db } = await seeded();
    await expect(
      saveConceptVersioned(prisma, KEY, {
        schemaLinksPatch: { upsert: [{ schemaId: 'defectiveness' }] },
      }),
    ).rejects.toMatchObject({ status: 409 });
    expect(db.row.schemaLinks).toBe(BROKEN);
  });

  it('append в нечитаемое поле → 409; в читаемое — проходит', async () => {
    const { prisma, db } = await seeded();
    const deps = { prisma, relations: { assertHasClient: jest.fn() } } as any;
    await expect(
      appendToConcept(deps, KEY, {
        schemaLinks: [
          {
            schemaId: 'defectiveness',
            belief: 'б',
            origin: 'о',
            needIds: ['attachment'],
          },
        ],
      } as any),
    ).rejects.toMatchObject({ status: 409 });
    expect(db.row.schemaLinks).toBe(BROKEN);
    await appendToConcept(deps, KEY, { concernIds: ['c1'] });
    expect(db.row.schemaLinks).toBe(BROKEN);
    expect(decryptConceptFields(db.row).concernIds).toEqual(['c1']);
  });

  it('правка читаемого поля (goals) проходит, нечитаемое не тронуто', async () => {
    const { prisma, db } = await seeded();
    await saveConceptVersioned(prisma, KEY, { goals: 'новое' });
    expect(decryptConceptFields(db.row).goals).toBe('новое');
    expect(db.row.schemaLinks).toBe(BROKEN);
  });
});
