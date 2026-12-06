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
  ...(require('./concept-needs') as typeof import('./concept-needs')),
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ...(require('../utils/crypto') as typeof import('../utils/crypto')),
}));
const {
  saveConceptVersioned,
  appendToConcept,
  saveConceptNeeds,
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
  it('колесо в снимке истории (после слияния) отдаётся расшифрованным', () => {
    const wheel = [{ needId: 'attachment', ratings: { now: 3 }, notes: {} }];
    const cipher = m.encryptJson(wheel) as string;
    const v = conceptView({ id: 1, history: [] } as any, [
      { savedAt: 'x', needLinks: cipher },
    ]) as any;
    expect(v.history[0].needLinks).toEqual(wheel);
    expect(JSON.stringify(v)).not.toContain(cipher);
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

describe('колесо потребностей и «Восстановить» при нечитаемом', () => {
  const WHEEL = [{ needId: 'attachment', ratings: { now: 5 }, notes: {} }];

  it('needLinks при нечитаемом колесе → 409, шифротекст на месте', async () => {
    const { prisma, db } = makePrisma();
    await saveConceptVersioned(prisma, KEY, { baseVersion: null, goals: 'г' });
    db.row.needLinks = BROKEN;
    const deps = { prisma, relations: { assertHasClient: jest.fn() } } as any;
    await expect(saveConceptNeeds(deps, KEY, WHEEL)).rejects.toMatchObject({
      status: 409,
    });
    expect(db.row.needLinks).toBe(BROKEN);
    expect((conceptView(db.row, []) as any).unreadable).toEqual(['needLinks']);
  });

  it('колесо читаемое или строки ещё нет — пишется', async () => {
    const { prisma, db } = makePrisma();
    const deps = { prisma, relations: { assertHasClient: jest.fn() } } as any;
    await saveConceptNeeds(deps, KEY, WHEEL);
    await saveConceptNeeds(deps, KEY, []);
    expect(db.row.needLinks).not.toBe(BROKEN);
  });

  it('«Восстановить» поверх нечитаемого текущего поля → 409, шифротекст на месте', async () => {
    const { prisma, db } = makePrisma();
    await saveConceptVersioned(prisma, KEY, { baseVersion: null, goals: 'г' });
    db.row.goals = BROKEN;
    await expect(
      saveConceptVersioned(prisma, KEY, { restore: true, goals: '' }),
    ).rejects.toMatchObject({ status: 409 });
    expect(db.row.goals).toBe(BROKEN);
  });

  it('«Восстановить» снимок с битым шифротекстом → 409, текущее поле на месте', async () => {
    const { prisma, db } = makePrisma();
    await saveConceptVersioned(prisma, KEY, { baseVersion: null, goals: 'г' });
    const cur = db.row.goals;
    const savedAt = '2026-11-01T00:00:00.000Z';
    db.row.history = [{ savedAt, goals: BROKEN, schemaIds: [] }];
    await expect(
      saveConceptVersioned(prisma, KEY, {
        restore: true,
        restoreSavedAt: savedAt,
        goals: '',
      }),
    ).rejects.toMatchObject({ status: 409 });
    expect(db.row.goals).toBe(cur);
  });

  it('снимок с битым шифротекстом помечен unreadable, шифротекст наружу не идёт', () => {
    const v = conceptView({ id: 1, history: [] } as any, [
      { savedAt: '2026-11-01T00:00:00.000Z', goals: BROKEN, schemaIds: [] },
    ]) as any;
    expect(v.history[0].unreadable).toEqual(['goals']);
    expect(JSON.stringify(v)).not.toContain(BROKEN);
  });
});
