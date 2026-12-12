// Терапевт с офлайн-клиентом для сверки стаба кабинета (test/browser-stub-contract.e2e-spec.ts):
// заводятся так же, как их заводит сайт; номер клиента выдаёт база и подставляется в путь ручки.
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import {
  OFFLINE_CLIENT,
  THERAPIST_NAME,
} from '../../e2e-browser/support/therapistCabinet';
import { TestApp } from './build-test-app';
import { signAccessToken } from './jwt';

/** Терапевт с ролью и therapistMode, как после одобрения заявки. */
export const createStubTherapist = (prisma: TestApp['prisma'], id: bigint) =>
  prisma.user.create({
    data: {
      id,
      role: 'THERAPIST',
      therapistMode: true,
      firstName: THERAPIST_NAME,
      addressForm: 'ty',
      disclaimerAccepted: true,
    },
  });

/** Запрос от имени `token`, как его шлёт сайт (CSRF-заголовок x-requested-with). */
export const sendAs = (
  app: INestApplication,
  token: string,
  method: 'POST' | 'DELETE',
  path: string,
  body: object = {},
) =>
  request(app.getHttpServer())
    [method === 'POST' ? 'post' : 'delete'](path)
    .set('Authorization', `Bearer ${token}`)
    .set('x-requested-with', 'webapp')
    .send(body);

export async function therapistWithClient(
  app: INestApplication,
  prisma: TestApp['prisma'],
  therapistId: bigint,
  secret: string,
) {
  await createStubTherapist(prisma, therapistId);
  const token = signAccessToken(therapistId, secret);
  const post = (path: string, body: object) =>
    sendAs(app, token, 'POST', path, body);
  const added = await post('/api/therapy/clients/virtual', {
    name: OFFLINE_CLIENT.name,
  });
  if (added.status !== 201) throw new Error(`clients/virtual: ${added.status}`);
  const [{ telegramId, urlCode }] = added.body as {
    telegramId: number;
    urlCode: string;
  }[];
  // Стаб адресует клиента кодом карточки, как сайт (Т8): в путь встаёт код, выданный базой.
  const pathOf = (key: string) =>
    key
      .split(' ')[1]
      .replace(new RegExp(`/${OFFLINE_CLIENT.urlCode}(?=/|$)`), `/${urlCode}`)
      .replace(
        new RegExp(`/${OFFLINE_CLIENT.telegramId}(?=/|$)`),
        `/${telegramId}`,
      );
  return { token, clientId: String(telegramId), pathOf, post };
}
