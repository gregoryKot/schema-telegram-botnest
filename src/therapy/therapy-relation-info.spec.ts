import { getRelationInfo } from './therapy-relation-info';

const THERAPIST_ID = 1n;
const CLIENT_ID = 2n;
const OWN_THERAPIST_ID = 3n;

function prismaFor(role: 'THERAPIST' | 'CLIENT') {
  return {
    user: { findUnique: async () => ({ role }) },
    clientConceptualization: { findUnique: async () => null },
    therapyPath: { findUnique: async () => null },
    therapyRelation: {
      findFirst: async () => ({
        code: 'AS-THERAPIST',
        clientId: CLIENT_ID,
        client: { firstName: 'Клиент' },
      }),
      findMany: async () => [
        {
          code: 'AS-CLIENT',
          nextSession: null,
          meetingDays: [],
          therapist: {
            id: OWN_THERAPIST_ID,
            firstName: 'Мой',
            role: 'THERAPIST',
          },
        },
      ],
    },
  } as never;
}

describe('getRelationInfo', () => {
  it('Т2: терапевт, сам чей-то клиент, получает обе стороны', async () => {
    const info = await getRelationInfo(prismaFor('THERAPIST'), THERAPIST_ID);
    expect(info).toMatchObject({ role: 'therapist', partnerId: CLIENT_ID });
    expect(info?.asClient).toMatchObject({
      role: 'client',
      partnerId: OWN_THERAPIST_ID,
    });
  });

  it('клиент видит только свою сторону', async () => {
    const info = await getRelationInfo(prismaFor('CLIENT'), THERAPIST_ID);
    expect(info).toMatchObject({ role: 'client', partnerId: OWN_THERAPIST_ID });
    expect(info?.asClient).toBeUndefined();
  });
});
