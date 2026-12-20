import { getRelationInfo } from './therapy-relation-info';

const THERAPIST_ID = 1n;
const CLIENT_ID = 2n;
const OWN_THERAPIST_ID = 3n;

const WEB_THERAPIST_ID = 1_000_000_000_000_007n; // веб-аккаунт (user-id-range.ts)

function prismaFor(
  role: 'THERAPIST' | 'CLIENT',
  own = OWN_THERAPIST_ID,
  linkedTelegram: string | null = null,
) {
  return {
    user: { findUnique: async () => ({ role }) },
    authProvider: {
      findFirst: async () =>
        linkedTelegram ? { providerId: linkedTelegram } : null,
    },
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
            id: own,
            firstName: 'Мой',
            role: 'THERAPIST',
          },
        },
      ],
    },
  } as never;
}

describe('getRelationInfo', () => {
  it('Т2: терапевт, сам чей-то клиент, получает обе стороны — без id клиента', async () => {
    const info = await getRelationInfo(prismaFor('THERAPIST'), THERAPIST_ID);
    expect(info).toMatchObject({ role: 'therapist', partnerName: 'Клиент' });
    expect(
      JSON.stringify(info, (_k, v: unknown) =>
        typeof v === 'bigint' ? String(v) : v,
      ),
    ).not.toContain(String(CLIENT_ID));
    expect(info?.asClient).toMatchObject({
      role: 'client',
      therapistChatUrl: `tg://user?id=${OWN_THERAPIST_ID}`,
    });
  });

  it('клиент видит только свою сторону; чат — ссылкой, не числом', async () => {
    const info = await getRelationInfo(prismaFor('CLIENT'), THERAPIST_ID);
    expect(info).toMatchObject({
      role: 'client',
      therapistChatUrl: `tg://user?id=${OWN_THERAPIST_ID}`,
    });
    expect(info).not.toHaveProperty('partnerId');
    expect(info?.asClient).toBeUndefined();
  });

  it('терапевт с веб-аккаунтом: чат по его Telegram-входу, без входа — чата нет', async () => {
    const linked = prismaFor('CLIENT', WEB_THERAPIST_ID, '777000111');
    expect((await getRelationInfo(linked, CLIENT_ID))?.therapistChatUrl).toBe(
      'tg://user?id=777000111',
    );
    const bare = prismaFor('CLIENT', WEB_THERAPIST_ID);
    expect(
      (await getRelationInfo(bare, CLIENT_ID))?.therapistChatUrl,
    ).toBeNull();
  });
});
