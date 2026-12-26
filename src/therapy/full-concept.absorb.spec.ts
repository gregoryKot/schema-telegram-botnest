// Уход проигравшего документа пары: свод глав и нечитаемый шифротекст.
import { FULL_CONCEPT_SCHEMA } from './full-concept.fold';

// Ключ шифрования читается при загрузке модуля: сначала env, потом require.
let cipher: typeof import('../utils/crypto');
let absorbFullConcept: typeof import('./full-concept.absorb').absorbFullConcept;

const at = new Date('2026-06-01T00:00:00Z');
const BROKEN = Buffer.alloc(48, 7).toString('base64');

const doc = (id: number, data: unknown) => ({
  id,
  updatedAt: at,
  data: cipher.encryptRecord({ data }, FULL_CONCEPT_SCHEMA).data,
});

function make() {
  const fullConcept = {
    update: jest.fn(
      async (_a: { where: object; data: { data?: string } }) => 0,
    ),
    delete: jest.fn(async (_a: object) => 0),
  };
  return { fullConcept, tx: { fullConcept } as never };
}

describe('absorbFullConcept', () => {
  const key = process.env.ENCRYPTION_KEY;
  beforeAll(() => {
    process.env.ENCRYPTION_KEY = 'a'.repeat(64);
    jest.isolateModules(() => {
      /* eslint-disable @typescript-eslint/no-require-imports */
      cipher = require('../utils/crypto') as typeof cipher;
      ({ absorbFullConcept } =
        require('./full-concept.absorb') as typeof import('./full-concept.absorb'));
      /* eslint-enable @typescript-eslint/no-require-imports */
    });
  });
  afterAll(() => {
    if (key === undefined) delete process.env.ENCRYPTION_KEY;
    else process.env.ENCRYPTION_KEY = key;
  });

  it('недостающие главы — в победителя заново зашифрованными, проигравший удалён', async () => {
    const { tx, fullConcept } = make();
    await absorbFullConcept(
      tx,
      doc(1, { person: { age: '30' } }),
      doc(2, { person: { age: '99' }, roots: { childhood: 'z' } }),
    );
    const [{ where, data }] = fullConcept.update.mock.calls[0];
    expect(where).toEqual({ id: 1, updatedAt: at });
    expect(data.data).not.toContain('childhood');
    expect(
      cipher.decryptRecord({ data: data.data as unknown }, FULL_CONCEPT_SCHEMA)
        .data,
    ).toEqual({ person: { age: '30' }, roots: { childhood: 'z' } });
    expect(fullConcept.delete).toHaveBeenCalledWith({ where: { id: 2 } });
  });

  it('добавить нечего — победитель не переписывается', async () => {
    const { tx, fullConcept } = make();
    await absorbFullConcept(tx, doc(1, { person: {} }), doc(2, { person: {} }));
    expect(fullConcept.update).not.toHaveBeenCalled();
    expect(fullConcept.delete).toHaveBeenCalledWith({ where: { id: 2 } });
  });

  it.each(['победитель', 'проигравший'])(
    'не читается %s — победитель не переписывается, проигравший удалён',
    async (which) => {
      const { tx, fullConcept } = make();
      const good = (id: number) => doc(id, { roots: {} });
      const bad = (id: number) => ({ id, updatedAt: at, data: BROKEN });
      const winnerBad = which === 'победитель';
      await absorbFullConcept(
        tx,
        winnerBad ? bad(1) : good(1),
        winnerBad ? good(2) : bad(2),
      );
      expect(fullConcept.update).not.toHaveBeenCalled();
      expect(fullConcept.delete).toHaveBeenCalledWith({ where: { id: 2 } });
    },
  );
});
