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

export async function therapistWithClient(
  app: INestApplication,
  prisma: TestApp['prisma'],
  therapistId: bigint,
  secret: string,
) {
  await prisma.user.create({
    data: {
      id: therapistId,
      role: 'THERAPIST',
      therapistMode: true,
      firstName: THERAPIST_NAME,
      addressForm: 'ty',
      disclaimerAccepted: true,
    },
  });
  const token = signAccessToken(therapistId, secret);
  const post = (path: string, body: object) =>
    request(app.getHttpServer())
      .post(path)
      .set('Authorization', `Bearer ${token}`)
      .set('x-requested-with', 'webapp')
      .send(body);
  const added = await post('/api/therapy/clients/virtual', {
    name: OFFLINE_CLIENT.name,
  });
  if (added.status !== 201) throw new Error(`clients/virtual: ${added.status}`);
  const [{ telegramId }] = added.body as { telegramId: number }[];
  const pathOf = (key: string) =>
    key
      .split(' ')[1]
      .replace(
        new RegExp(`/${OFFLINE_CLIENT.telegramId}(?=/|$)`),
        `/${telegramId}`,
      );
  return { token, clientId: String(telegramId), pathOf, post };
}
