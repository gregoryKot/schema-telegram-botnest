// Терапевт и клиент со своим аккаунтом для сверки стаба (e2e-browser/support/liveClientData.ts):
// клиент подключается по приглашению, как на сайте; записи — шагами seed, номера клиента и карты
// встают в путь ручки вместо номеров стаба.
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { CONSENT_VERSION } from '../../e2e-browser/support/consentVersion';
import {
  LIVE_CLIENT,
  LIVE_FORMER_CODE,
  LIVE_MAP_ID,
  type LiveCase,
} from '../../e2e-browser/support/liveClientData';
import { TestApp } from './build-test-app';
import { codeFor } from './card-code';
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
  const join = await sendAs(app, token.client, 'POST', '/api/therapy/join', {
    code: (invite.body as { code: string }).code,
  });
  if (join.status >= 300) throw new Error(`${key}: join → ${join.status}`);
  // therapy-API адресует клиента кодом карточки (Т8), не числовым id.
  const clientCode = await codeFor(prisma, therapistId, clientId);
  const steps = c.seed(clientCode);
  let mapId = LIVE_MAP_ID;
  for (const s of steps) {
    const res = await sendAs(app, token[s.as], s.method, s.path, s.body);
    if (res.status >= 300) throw new Error(`${key}: ${s.path} → ${res.status}`);
    if ('mapId' in s && s.mapId) mapId = (res.body as { id: number }).id;
  }
  const raw = key.split(' ')[1];
  // Бывший клиент — по коду карточки, как его адресует сайт (Т8).
  const former = segment(LIVE_FORMER_CODE).test(raw)
    ? await formerCode(app, token.therapist)
    : LIVE_FORMER_CODE;
  const path = raw
    .replace(segment(LIVE_CLIENT.telegramId), `/${clientCode}`)
    .replace(segment(LIVE_FORMER_CODE), `/${former}`)
    .replace(segment(LIVE_MAP_ID), `/${mapId}`);
  return { path, token: token[c.reader] };
}

/** Код завершённой связи — как его видит сайт в «Бывших клиентах»; бывшего нет — пусто. */
async function formerCode(
  app: INestApplication,
  token: string,
): Promise<string> {
  const res = await request(app.getHttpServer())
    .get('/api/therapy/former-clients')
    .set('Authorization', `Bearer ${token}`);
  const body = res.body as { clients?: { urlCode: string }[] };
  return body.clients?.[0]?.urlCode ?? '';
}
