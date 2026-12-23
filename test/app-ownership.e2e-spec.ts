// e2e SMOKE (TEST_COVERAGE_PLAN.md, этап 1 п.7) — продолжение app-auth.e2e-spec.ts.
// Тот же AppModule/build-test-app.ts (см. заголовок соседнего файла для деталей
// того, что подменено и что не покрыто).
//
// Этот файл: (3) ownership-изоляция через реальный HTTP-стек — пользователь B
// не видит карточки пользователя A через тот же GET-эндпоинт, при том что
// фильтрация по userId происходит внутри NotesService (WHERE userId), а не
// на уровне ответа; (4) BigInt→number сериализация ответа не падает и не
// путает пользователей (userId в ответе — number, соответствующий владельцу).
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import {
  cleanupOwnershipFixtures,
  seedUsers,
} from './e2e-support/cleanup-fixtures';

describe('e2e smoke: ownership isolation + BigInt serialization (app-ownership)', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];

  const secret = () => process.env.JWT_SECRET as string;
  const USER_A = 1_000_000_000_000_001n;
  const USER_B = 1_000_000_000_000_002n;
  const USER_BIGINT_SANITY = 2_000_000_000_000_003n;
  const ALL_USER_IDS = [USER_A, USER_B, USER_BIGINT_SANITY];

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    // Изоляция между прогонами (TEST_TRUST_PLAN.md, п.1) — обязательна на
    // реальном Postgres (E2E_REAL_DB=1): без неё повторный локальный прогон
    // падает на @@unique([userId, schemaId]) при втором upsert-е с тем же
    // schemaId. На фейке — no-op (свежий in-memory прогон на файл).
    await cleanupOwnershipFixtures(prisma, ALL_USER_IDS);
    // Guard больше не воскрешает строку по Bearer-токену — заводим явно.
    await seedUsers(prisma, ALL_USER_IDS);
  });

  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, ALL_USER_IDS);
    await app.close();
  });

  it('User B не видит schema-notes пользователя A (изоляция по userId в HTTP-ответе)', async () => {
    const tokenA = signAccessToken(USER_A, secret());
    const tokenB = signAccessToken(USER_B, secret());

    const create = await request(app.getHttpServer())
      .post('/api/schema-notes')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ schemaId: 'abandonment', triggers: 'секрет пользователя A' });
    expect(create.status).toBeLessThan(300);

    const asOwner = await request(app.getHttpServer())
      .get('/api/schema-notes')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(asOwner.status).toBe(200);
    expect(asOwner.body).toHaveLength(1);
    expect(asOwner.body[0].schemaId).toBe('abandonment');

    const asOther = await request(app.getHttpServer())
      .get('/api/schema-notes')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(asOther.status).toBe(200);
    // Ключевая проверка: чужая карточка не протекает через список другого
    // пользователя — фильтрация по userId реально дошла до ответа HTTP, а
    // не только до аргумента вызова fake-prisma в юнит-тесте сервиса.
    expect(asOther.body).toHaveLength(0);

    // Sanity: БД действительно хранит обе строки под разными userId —
    // изоляция проверена на уровне ответа API, а не потому что данных
    // попросту не было. Фильтруем по userId (не read-all таблицы) — на
    // реальном Postgres в той же таблице могут лежать строки других
    // ownership-спеков этого же CI-прогона.
    const aRows = await prisma.userSchemaNote.findMany({
      where: { userId: USER_A },
    });
    expect(aRows).toHaveLength(1);
    expect(aRows[0].userId).toBe(USER_A);
  });

  it('User B не может достучаться до mode-notes пользователя A тем же путём', async () => {
    const tokenA = signAccessToken(USER_A, secret());
    const tokenB = signAccessToken(USER_B, secret());

    await request(app.getHttpServer())
      .post('/api/mode-notes')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ modeId: 'vulnerable_child', triggers: 'секрет A' });

    const asOther = await request(app.getHttpServer())
      .get('/api/mode-notes')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(asOther.status).toBe(200);
    expect(asOther.body).toHaveLength(0);
  });

  it('карточки: пользователь B не удаляет чужую, владелец очищает поле и удаляет карточку (DELETE видно везде)', async () => {
    const tokenA = signAccessToken(USER_A, secret());
    const tokenB = signAccessToken(USER_B, secret());
    const http = () => request(app.getHttpServer());
    const schemaId = 'mistrust';
    const modeId = 'angry_child';
    const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

    await http()
      .post('/api/schema-notes')
      .set(auth(tokenA))
      .send({ schemaId: 'mistrust', triggers: 'раз', thoughts: 'два' });
    await http()
      .post('/api/mode-notes')
      .set(auth(tokenA))
      .send({ modeId: 'angry_child', feelings: 'злость' });

    // чужой DELETE ничего не трогает
    await http().delete(`/api/schema-notes/${schemaId}`).set(auth(tokenB));
    await http().delete(`/api/mode-notes/${modeId}`).set(auth(tokenB));
    expect(
      (await http().get('/api/schema-notes').set(auth(tokenA))).body.some(
        (n: any) => n.schemaId === 'mistrust',
      ),
    ).toBe(true);

    // очистка одного поля: остальное цело
    await http()
      .post('/api/schema-notes')
      .set(auth(tokenA))
      .send({ schemaId: 'mistrust', clearFields: ['thoughts'] });
    const after = (
      await http().get('/api/schema-notes').set(auth(tokenA))
    ).body.find((n: any) => n.schemaId === 'mistrust');
    expect(after.thoughts).toBe('');
    expect(after.triggers).toBe('раз');

    // удаление целиком
    expect(
      (await http().delete(`/api/schema-notes/${schemaId}`).set(auth(tokenA)))
        .status,
    ).toBeLessThan(300);
    await http().delete(`/api/mode-notes/${modeId}`).set(auth(tokenA));
    const left = await http().get('/api/schema-notes').set(auth(tokenA));
    expect(left.body.some((n: any) => n.schemaId === 'mistrust')).toBe(false);
    const modes = await http().get('/api/mode-notes').set(auth(tokenA));
    expect(modes.body.some((n: any) => n.modeId === 'angry_child')).toBe(false);
  });

  it('счётчик «Мне плохо»: владелец видит своё число, чужие карточки в него не попадают', async () => {
    const tokenA = signAccessToken(USER_A, secret());
    const tokenB = signAccessToken(USER_B, secret());
    const createCard = () =>
      request(app.getHttpServer())
        .post('/api/flashcards')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ modeId: 'vulnerable_child', needId: 'attachment' });
    expect((await createCard()).status).toBeLessThan(300);
    expect((await createCard()).status).toBeLessThan(300);

    // 200 с числом, а не 400: маршрут стоит выше flashcards/:id и до parseId не доходит.
    const asOwner = await request(app.getHttpServer())
      .get('/api/flashcards/count')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(asOwner.status).toBe(200);
    expect(asOwner.body).toEqual({ count: 2 });

    const asOther = await request(app.getHttpServer())
      .get('/api/flashcards/count')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(asOther.status).toBe(200);
    expect(asOther.body).toEqual({ count: 0 });
  });

  it('GET diary/count: считает только записи владельца', async () => {
    const tokenA = signAccessToken(USER_A, secret());
    const tokenB = signAccessToken(USER_B, secret());
    const count = async (token: string) => {
      const res = await request(app.getHttpServer())
        .get('/api/diary/count')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      return (res.body as { count: number }).count;
    };
    const before = { a: await count(tokenA), b: await count(tokenB) };
    const created = await request(app.getHttpServer())
      .post('/api/diary/mode')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ modeId: 'vulnerable_child', situation: 'разговор' });
    expect(created.status).toBeLessThan(300);

    expect(await count(tokenA)).toBe(before.a + 1);
    expect(await count(tokenB)).toBe(before.b);
  });

  it('BigInt userId сериализуется в JSON-ответе как number, привязанный к владельцу', async () => {
    const owner = USER_BIGINT_SANITY;
    const token = signAccessToken(owner, secret());

    await request(app.getHttpServer())
      .post('/api/schema-notes')
      .set('Authorization', `Bearer ${token}`)
      .send({ schemaId: 'defectiveness', triggers: 'bigint sanity' });

    const res = await request(app.getHttpServer())
      .get('/api/schema-notes')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    const row = res.body.find((r: any) => r.schemaId === 'defectiveness');
    expect(row).toBeDefined();
    // main.ts ставит BigInt.prototype.toJSON (число для безопасных id); без этого
    // JSON.stringify на объекте с полем-BigInt бросает TypeError и запрос
    // упал бы 500-кой ещё до вопроса про owner-изоляцию.
    expect(typeof row.userId).toBe('number');
    expect(row.userId).toBe(Number(owner));
  });
});
