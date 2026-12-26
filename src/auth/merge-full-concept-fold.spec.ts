// Слияние аккаунтов: при паре у обоих строка source вливается в строку target.
import { absorbFullConcept } from '../therapy/full-concept.absorb';
import { foldFullConceptConflicts } from './merge-full-concept-fold';

jest.mock('../therapy/full-concept.absorb', () => ({
  absorbFullConcept: jest.fn(),
}));

const mine = { id: 2, therapistId: 2n, clientId: 7n };
const row = { id: 1, therapistId: 1n, clientId: 7n };

function make(found: typeof mine | null) {
  const fullConcept = {
    findMany: jest.fn().mockResolvedValueOnce([row]).mockResolvedValue([]),
    findFirst: jest.fn(async () => found),
  };
  return { fullConcept, tx: { fullConcept } as never };
}

describe('foldFullConceptConflicts', () => {
  beforeEach(() => jest.clearAllMocks());

  it('победитель — target, ключ пары — его', async () => {
    const { tx, fullConcept } = make(mine);
    await foldFullConceptConflicts(tx, 1n, 2n);
    expect(fullConcept.findMany).toHaveBeenCalledWith({
      where: { therapistId: 1n, NOT: { clientId: 2n } },
    });
    expect(fullConcept.findMany).toHaveBeenCalledWith({
      where: { clientId: 1n, NOT: { therapistId: 2n } },
    });
    expect(absorbFullConcept).toHaveBeenCalledWith(tx, mine, row, {
      therapistId: 2n,
      clientId: 7n,
    });
  });

  it('пары у target нет — строку переносит общий UPDATE, здесь ничего', async () => {
    const { tx, fullConcept } = make(null);
    await foldFullConceptConflicts(tx, 1n, 2n);
    expect(fullConcept.findFirst).toHaveBeenCalledWith({
      where: { therapistId: 2n, clientId: 7n },
    });
    expect(absorbFullConcept).not.toHaveBeenCalled();
  });
});
