import { ConceptIndexService } from './concept-index.service';
import { encryptConceptFields } from './concept-store';

const T1 = 11n;
const C1 = 21n;
const C2 = 22n;
const C3 = 24n;
const C_ENDED = 23n;

function make() {
  const rows = [
    {
      therapistId: T1,
      clientId: C1,
      ...encryptConceptFields({
        modeIds: ['vulnerable_child'],
        schemaIds: ['abandonment'],
        concernIds: ['bpd'],
      }),
    },
    {
      therapistId: T1,
      clientId: C2,
      ...encryptConceptFields({ modeIds: [], schemaIds: [] }),
    },
    {
      therapistId: T1,
      clientId: C3,
      ...encryptConceptFields({ concernIds: ['anxiety'] }),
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
  const relations = [
    { therapistId: T1, clientId: C1, status: 'active' },
    { therapistId: T1, clientId: C2, status: 'active' },
    { therapistId: T1, clientId: C3, status: 'active' },
    { therapistId: T1, clientId: C_ENDED, status: 'ended' },
    { therapistId: T1, clientId: null, status: 'active' },
  ];
  const prisma = {
    therapyRelation: {
      findMany: jest.fn(
        async ({ where }: { where: { therapistId: bigint; status: string } }) =>
          relations.filter(
            (r) =>
              r.therapistId === where.therapistId && r.status === where.status,
          ),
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
  it('отдаёт расшифрованные режимы, схемы и запросы только действующих клиентов, пустых пропускает', async () => {
    expect(await make().index(T1)).toEqual([
      {
        clientId: '21',
        modeIds: ['vulnerable_child'],
        schemaIds: ['abandonment'],
        concernIds: ['bpd'],
      },
      { clientId: '24', modeIds: [], schemaIds: [], concernIds: ['anxiety'] },
    ]);
  });

  it('разорванная связь и связь без клиента в ответ не попадают', async () => {
    const ids = (await make().index(T1)).map((e) => e.clientId);
    expect(ids).not.toContain(String(C_ENDED));
    expect(ids).toEqual(['21', '24']);
  });

  it('чужой терапевт не видит клиентов другого', async () => {
    expect(await make().index(12n)).toEqual([]);
  });
});
