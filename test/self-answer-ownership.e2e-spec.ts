// e2e «Ответить себе»: ownership новой ручки и путь «сохранил → нашёл» в счётчике «Мой путь»
// (все четыре источника слов себе). Гоняется на фейке и на живом Postgres.
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import {
  cleanupOwnershipFixtures,
  seedUsers,
} from './e2e-support/cleanup-fixtures';

describe('e2e smoke: ownership «Ответить себе»', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];

  const secret = () => process.env.JWT_SECRET as string;
  const USER_A = 1_000_000_000_000_111n;
  const USER_B = 1_000_000_000_000_112n;
  const ALL = [USER_A, USER_B];

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await cleanupOwnershipFixtures(prisma, ALL);
    await seedUsers(prisma, ALL);
  });

  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, ALL);
    await app.close();
  });

  const as = (user: bigint) => {
    const auth = `Bearer ${signAccessToken(user, secret())}`;
    const http = () => request(app.getHttpServer());
    return {
      get: (url: string) => http().get(url).set('Authorization', auth),
      delete: (url: string) => http().delete(url).set('Authorization', auth),
      post: (url: string, body: object) =>
        http().post(url).set('Authorization', auth).send(body),
    };
  };
  const counted = async (user: bigint) =>
    (await as(user).get('/api/journey')).body.counts.selfAnswers;

  it('A видит свой ответ и счётчик, B — нет; чужой не удалить', async () => {
    const created = await as(USER_A).post('/api/self-answers', {
      text: 'Сейчас одиноко. Это можно чувствовать.',
      modeId: 'detached_self_soother',
    });
    expect(created.status).toBeLessThan(300);
    const mine = await as(USER_A).get('/api/self-answers');
    expect(mine.body).toHaveLength(1);
    expect(mine.body[0]).toMatchObject({
      text: 'Сейчас одиноко. Это можно чувствовать.',
      modeId: 'detached_self_soother',
    });
    expect((await as(USER_B).get('/api/self-answers')).body).toEqual([]);
    expect(await counted(USER_A)).toBe(1);
    expect(await counted(USER_B)).toBe(0);

    expect(
      (await as(USER_B).delete(`/api/self-answers/${created.body.id}`)).status,
    ).toBe(404);
    expect(
      (await as(USER_A).delete(`/api/self-answers/${created.body.id}`)).status,
    ).toBeLessThan(300);
    expect((await as(USER_A).get('/api/self-answers')).body).toEqual([]);
    expect(await counted(USER_A)).toBe(0);
  });

  it('пустой и пробельный текст не сохраняются; без входа — 401', async () => {
    for (const text of ['', '   '])
      expect(
        (await as(USER_A).post('/api/self-answers', { text })).status,
      ).toBe(400);
    const anon = await request(app.getHttpServer()).get('/api/self-answers');
    expect(anon.status).toBe(401);
  });

  it('счётчик складывает дневник режимов, карточку и «Разбор фразы»', async () => {
    const before = await counted(USER_A);
    const me = as(USER_A);
    await me.post('/api/diary/mode', {
      modeId: 'vulnerable_child',
      situation: 'вечер',
      healthyResponse: 'Я рядом',
    });
    await me.post('/api/diary/mode', {
      modeId: 'vulnerable_child',
      situation: 'без ответа',
    });
    await me.post('/api/mode-notes', {
      modeId: 'vulnerable_child',
      healthyView: 'Можно не спешить',
    });
    await me.post('/api/phrase-checks', {
      phrase: 'всё зря',
      marks: [],
      rewrite: 'сегодня вышло не всё',
      inWarmWords: true,
    });
    expect(await counted(USER_A)).toBe(before + 3);
  });
});
