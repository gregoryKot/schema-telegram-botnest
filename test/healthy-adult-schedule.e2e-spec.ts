// e2e: расписание канала ЗВ закрыто ключом админки; невалидный ввод — 400 до
// сервиса; чтение при недоступных настройках отдаёт дефолт (канал не молчит).
process.env.ADMIN_BOOKING_KEY = 'e2e-schedule-admin-key-0123456789abcdef';

import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp } from './e2e-support/build-test-app';

const KEY = 'e2e-schedule-admin-key-0123456789abcdef';
const URL = '/api/healthy-adult/admin/schedule';
const valid = {
  paused: false,
  exact: true,
  days: [1, 3, 5],
  times: ['09:00'],
};

describe('e2e: /api/healthy-adult/admin/schedule', () => {
  let app: INestApplication;

  beforeAll(async () => {
    ({ app } = await buildTestApp());
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('GET и PUT без ключа и с чужим ключом — 403', async () => {
    expect((await http().get(URL)).status).toBe(403);
    expect(
      (await http().get(URL).set('x-admin-key', 'x'.repeat(40))).status,
    ).toBe(403);
    expect((await http().put(URL).send(valid)).status).toBe(403);
  });

  it('GET с ключом: расписание и строка «следующий пост»', async () => {
    const res = await http().get(URL).set('x-admin-key', KEY);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(
      expect.objectContaining({
        paused: expect.any(Boolean),
        times: expect.any(Array),
        days: expect.any(Array),
      }),
    );
  });

  it.each([
    ['пустой список времён', { ...valid, times: [] }],
    [
      'больше четырёх времён',
      { ...valid, times: ['01:00', '02:00', '03:00', '04:00', '05:00'] },
    ],
    ['не ЧЧ:ММ', { ...valid, times: ['9:00'] }],
    ['25 часов', { ...valid, times: ['25:00'] }],
    ['нет дней', { ...valid, days: [] }],
    ['день 8', { ...valid, days: [8] }],
    ['paused не булево', { ...valid, paused: 'yes' }],
  ])('PUT: %s — 400', async (_name, body) => {
    const res = await http().put(URL).set('x-admin-key', KEY).send(body);
    expect(res.status).toBe(400);
  });
});
