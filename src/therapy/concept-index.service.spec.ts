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
    { therapistId: T1, clientId: C1, status: 'active', urlCode: 'aaaaaaaa' },
    { therapistId: T1, clientId: C2, status: 'active', urlCode: 'bbbbbbbb' },
    { therapistId: T1, clientId: C3, status: 'active', urlCode: 'cccccccc' },
    {
      therapistId: T1,
      clientId: C_ENDED,
      status: 'ended',
      urlCode: 'dddddddd',
    },
    { therapistId: T1, clientId: null, status: 'active', urlCode: 'eeeeeeee' },
  ];
  const plan = [
    {
      therapistId: T1,
      clientId: C1,
      status: 'active',
      sourceAddress: 'mode:vulnerable_child/cognitive',
      sourceKind: null,
      sourceId: null,
      sourceField: null,
    },
    {
      therapistId: T1,
      clientId: C1,
      status: 'done',
      sourceAddress: 'mode:vulnerable_child/cognitive',
      sourceKind: null,
      sourceId: null,
      sourceField: null,
    },
    {
      therapistId: T1,
      clientId: C2,
      status: 'planned',
      sourceAddress: null,
      sourceKind: 'technique',
      sourceId: 'chairwork',
      sourceField: 'when',
    },
    {
      therapistId: T1,
      clientId: C2,
      status: 'dropped',
      sourceAddress: 'schema:abandonment/coping',
      sourceKind: null,
      sourceId: null,
      sourceField: null,
    },
    {
      therapistId: T1,
      clientId: C3,
      status: 'planned',
      sourceAddress: null,
      sourceKind: null,
      sourceId: null,
      sourceField: null,
    },
    {
      therapistId: T1,
      clientId: C_ENDED,
      status: 'planned',
      sourceAddress: 'mode:angry_child/cognitive',
      sourceKind: null,
      sourceId: null,
      sourceField: null,
    },
  ];
  type PlanWhere = {
    therapistId: bigint;
    clientId: { in: bigint[] };
    status: { not: string };
  };
  const prisma = {
    therapyPlanItem: {
      findMany: jest.fn(async ({ where }: { where: PlanWhere }) =>
        plan.filter(
          (r) =>
            r.therapistId === where.therapistId &&
            where.clientId.in.includes(r.clientId) &&
            r.status !== where.status.not &&
            (r.sourceAddress !== null || r.sourceKind !== null),
        ),
      ),
    },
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
  it('отдаёт расшифрованные режимы, схемы и запросы и адреса плана только действующих клиентов, пустых пропускает', async () => {
    expect(await make().index(T1)).toEqual([
      {
        clientId: '21',
        urlCode: 'aaaaaaaa',
        modeIds: ['vulnerable_child'],
        schemaIds: ['abandonment'],
        concernIds: ['bpd'],
        planSources: [
          { sourceAddress: 'mode:vulnerable_child/cognitive', source: null },
        ],
      },
      {
        clientId: '24',
        urlCode: 'cccccccc',
        modeIds: [],
        schemaIds: [],
        concernIds: ['anxiety'],
        planSources: [],
      },
      {
        clientId: '22',
        urlCode: 'bbbbbbbb',
        modeIds: [],
        schemaIds: [],
        concernIds: [],
        planSources: [
          {
            sourceAddress: null,
            source: { kind: 'technique', id: 'chairwork', field: 'when' },
          },
        ],
      },
    ]);
  });

  it('разорванная связь и связь без клиента в ответ не попадают', async () => {
    const ids = (await make().index(T1)).map((e) => e.clientId);
    expect(ids).not.toContain(String(C_ENDED));
    expect(ids).toEqual(['21', '24', '22']);
  });

  it('снятый пункт плана источника не даёт, повтор — без дубля', async () => {
    const c2 = (await make().index(T1)).find((e) => e.clientId === '22');
    expect(c2?.planSources).toEqual([
      {
        sourceAddress: null,
        source: { kind: 'technique', id: 'chairwork', field: 'when' },
      },
    ]);
  });

  it('чужой терапевт не видит клиентов другого', async () => {
    expect(await make().index(12n)).toEqual([]);
  });
});
