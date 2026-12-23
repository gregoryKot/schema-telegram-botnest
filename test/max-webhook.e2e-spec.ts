// e2e SMOKE — вебхук бота MAX через реальный AppModule: без секрета площадки
// закрыт до разбора тела, с секретом отвечает только написавшему.
import { INestApplication } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';
import request from 'supertest';
import { MaxInboundService } from '../src/max/max-inbound.service';
import {
  SECRET_HEADER,
  WEBHOOK_PATH,
  webhookSecret,
} from '../src/max/max-webhook.config';
import { buildTestApp } from './e2e-support/build-test-app';

describe('e2e smoke: вебхук бота MAX (max-webhook)', () => {
  let app: INestApplication;
  let send: jest.SpyInstance;
  const fixture = JSON.parse(
    readFileSync(
      join(__dirname, 'fixtures/recorded/max-message-created.json'),
      'utf8',
    ),
  ) as { message: { body: { text: string } } };

  const post = (body: object, secret?: string) => {
    const req = request(app.getHttpServer()).post(`/${WEBHOOK_PATH}`);
    return (secret ? req.set(SECRET_HEADER, secret) : req).send(body);
  };
  const good = () => webhookSecret(process.env.MAX_BOT_TOKEN as string);

  beforeAll(async () => {
    ({ app } = await buildTestApp());
    send = jest
      .spyOn(app.get(MaxInboundService), 'send')
      .mockResolvedValue(undefined);
  });
  beforeEach(() => send.mockClear());
  afterAll(() => app.close());

  it('без секрета и с чужим — 403, даже на кривом теле; ответа нет', async () => {
    expect((await post(fixture)).status).toBe(403);
    expect((await post(fixture, 'a'.repeat(64))).status).toBe(403);
    expect((await post({ update_type: 1 })).status).toBe(403);
    expect(send).not.toHaveBeenCalled();
  });

  it('с секретом: кризисный текст → карточка написавшему', async () => {
    fixture.message.body.text = 'не хочу жить';
    expect((await post(fixture, good())).status).toBe(200);
    expect(send.mock.calls).toEqual([
      ['1000001', expect.stringContaining('8-800-100-49-94')],
    ]);
  });

  it('событие без сообщения — 200 без ответа, иначе MAX повторял бы его', async () => {
    const res = await post({ update_type: 'bot_started', chat_id: 1 }, good());
    expect(res.status).toBe(200);
    expect(send).not.toHaveBeenCalled();
  });
});
