// Терапевт и клиент со своим аккаунтом для сверки стаба (e2e-browser/support/liveClientData.ts):
// клиент подключается по приглашению, как на сайте; записи — шагами seed, номера клиента и карты
// встают в путь ручки вместо номеров стаба.
import { INestApplication } from '@nestjs/common';
import { CONSENT_VERSION } from '../../e2e-browser/support/consentVersion';
import {
  LIVE_CLIENT,
  LIVE_MAP_ID,
  type LiveCase,
} from '../../e2e-browser/support/liveClientData';
import { TestApp } from './build-test-app';
import { createStubTherapist, sendAs } from './stub-contract-cabinet';
import { signAccessToken } from './jwt';

const segment = (n: number | string) => new RegExp(`/${n}(?=/|$)`);

/** Заводит пару и записи кейса; возвращает путь ручки `key` и токен того, кто её читает. */
export async function liveCase(
  app: INestApplication,
  prisma: TestApp['prisma'],
  [therapistId, clientId]: [bigint, bigint],
  secret: string,
  key: string,
  c: LiveCase,
): Promise<{ path: string; token: string }> {
  await createStubTherapist(prisma, therapistId);
  await prisma.user.create({
    data: {
      id: clientId,
      role: 'CLIENT',
      firstName: LIVE_CLIENT.name,
      addressForm: 'ty',
      disclaimerAccepted: true,
      consentVersion: CONSENT_VERSION,
    },
  });
  const token = {
    therapist: signAccessToken(therapistId, secret),
    client: signAccessToken(clientId, secret),
  };
  const invite = await sendAs(
    app,
    token.therapist,
    'POST',
    '/api/therapy/invite',
  );
  const steps = [
    {
      as: 'client' as const,
      method: 'POST' as const,
      path: '/api/therapy/join',
      body: { code: (invite.body as { code: string }).code },
    },
    ...c.seed(String(clientId)),
  ];
  let mapId = LIVE_MAP_ID;
  for (const s of steps) {
    const res = await sendAs(app, token[s.as], s.method, s.path, s.body);
    if (res.status >= 300) throw new Error(`${key}: ${s.path} → ${res.status}`);
    if ('mapId' in s && s.mapId) mapId = (res.body as { id: number }).id;
  }
  const path = key
    .split(' ')[1]
    .replace(segment(LIVE_CLIENT.telegramId), `/${clientId}`)
    .replace(segment(LIVE_MAP_ID), `/${mapId}`);
  return { path, token: token[c.reader] };
}
