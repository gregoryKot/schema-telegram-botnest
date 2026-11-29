import { ConceptIndexService } from './concept-index.service';
import { encryptConceptFields } from './concept-store';

const T1 = 11n;
const C1 = 21n;
const C2 = 22n;
const C_ENDED = 23n;

function make() {
  const rows = [
    {
      therapistId: T1,
      clientId: C1,
      ...encryptConceptFields({
        modeIds: ['vulnerable_child'],
        schemaIds: ['abandonment'],
      }),
    },
    {
      therapistId: T1,
      clientId: C2,
      ...encryptConceptFields({ modeIds: [], schemaIds: [] }),
    },
    {
      therapistId: T1,
      clientId: C_ENDED,
      ...encryptConceptFields({ modeIds: ['angry_child'], schemaIds: [] }),
    },
    {
      therapistId: 12n,
      clientId: 99n,
      ...encryptConceptFields({ modeIds: ['x'], schemaIds: [] }),
    },
  ];
  const active = [
    { therapistId: T1, clientId: C1 },
    { therapistId: T1, clientId: C2 },
  ];
  const prisma = {
    therapyRelation: {
      findMany: jest.fn(async ({ where }: { where: { therapistId: bigint } }) =>
        active.filter((r) => r.therapistId === where.therapistId),
      ),
    },
    clientConceptualization: {
      findMany: jest.fn(
        async ({
          where,
        }: {
          where: { therapistId: bigint; clientId: { in: bigint[] } };
        }) =>
          rows.filter(
            (r) =>
              r.therapistId === where.therapistId &&
              where.clientId.in.includes(r.clientId),
          ),
      ),
    },
  };
  return new ConceptIndexService(prisma as never);
}

describe('ConceptIndexService', () => {
  it('отдаёт расшифрованные режимы и схемы только действующих клиентов, пустых пропускает', async () => {
    expect(await make().index(T1)).toEqual([
      {
        clientId: '21',
        modeIds: ['vulnerable_child'],
        schemaIds: ['abandonment'],
      },
    ]);
  });

  it('чужой терапевт не видит клиентов другого', async () => {
    expect(await make().index(12n)).toEqual([]);
  });
});
