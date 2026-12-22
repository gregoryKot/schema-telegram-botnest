// e2e: аудит 2026-11-29, связь терапевт ↔ клиент (Т1, Т2, Т9). Т1 — только на
// живом Postgres: частичный unique по clientId фейк не исполняет.
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import { codeFor } from './e2e-support/card-code';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';

const [TA, TB, X, Y, Z] = [1n, 2n, 3n, 4n, 5n].map(
  (n) => 4_300_000_000_000n + n,
);
const ALL = [TA, TB, X, Y, Z];
const ADDRESS = 'mode:vulnerable_child/experiential';
jest.setTimeout(60_000);
const itOnRealDb = process.env.E2E_REAL_DB === '1' ? it : it.skip;

describe('e2e: связь терапевт ↔ клиент, аудит 2026-11-29', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];

  const as = (userId: bigint) => {
    const token = signAccessToken(userId, process.env.JWT_SECRET as string);
    const send = (r: request.Test) => r.set('Authorization', `Bearer ${token}`);
    const http = () => request(app.getHttpServer());
    return {
      get: (u: string) => send(http().get(u)),
      post: (u: string, body: object = {}) => send(http().post(u)).send(body),
      put: (u: string, body: object = {}) => send(http().put(u)).send(body),
      delete: (u: string) => send(http().delete(u)),
    };
  };
  const connect = async (therapist: bigint, client: bigint) => {
    const inv = await as(therapist).post('/api/therapy/invite');
    const res = await as(client).post('/api/therapy/join', {
      code: inv.body.code,
    });
    expect(res.status).toBe(201);
  };

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await cleanupOwnershipFixtures(prisma, ALL);
    for (const id of [TA, TB])
      await prisma.user.create({ data: { id, role: 'THERAPIST' } });
    for (const id of [X, Y, Z])
      await prisma.user.create({ data: { id, role: 'CLIENT' } });
  });
  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, ALL);
    await app.close();
  });

  itOnRealDb(
    'Т1: два кода двух терапевтов параллельно — один активный терапевт',
    async () => {
      const [a, b] = await Promise.all([
        as(TA).post('/api/therapy/invite'),
        as(TB).post('/api/therapy/invite'),
      ]);
      const res = await Promise.all([
        as(Z).post('/api/therapy/join', { code: a.body.code }),
        as(Z).post('/api/therapy/join', { code: b.body.code }),
      ]);
      expect(res.map((r) => r.status).sort()).toEqual([201, 409]);
      const active = await prisma.therapyRelation.count({
        where: { clientId: Z, status: 'active' },
      });
      expect(active).toBe(1);
    },
  );

  it('Т2: терапевт, сам чей-то клиент, видит и клиентов, и своего терапевта', async () => {
    await connect(TA, X);
    await connect(TB, TA);
    const res = await as(TA).get('/api/therapy/relation');
    expect(res.status).toBe(200);
    expect(res.body.role).toBe('therapist');
    expect(res.body).not.toHaveProperty('partnerId'); // Т8 (В): id клиента не отдаётся
    expect(res.body.asClient.role).toBe('client');
    expect(res.body.asClient.therapistChatUrl).toBe(`tg://user?id=${TB}`);
  });

  it('Т9: посторонний и несуществующий клиент в DELETE clients — 404', async () => {
    const xCode = await codeFor(prisma, TA, X);
    expect(xCode).not.toBe('aaaaaaaa');
    expect((await as(TB).delete(`/api/therapy/clients/${xCode}`)).status).toBe(
      404,
    );
    expect((await as(TA).delete('/api/therapy/clients/-999999')).status).toBe(
      404,
    );
    expect(
      await prisma.therapyRelation.count({
        where: { clientId: X, status: 'active' },
      }),
    ).toBe(1);
  });

  it('Т9: бывший клиент — заметка не удаляется (404), guide-marks не отдаёт его код', async () => {
    await connect(TA, Y);
    const yCode = (await prisma.therapyRelation.findFirst({
      where: { therapistId: TA, clientId: Y },
    }))!.urlCode;
    const note = await as(TA).post(`/api/therapy/notes/${yCode}`, {
      date: '2026-11-01',
      text: 'заметка',
    });
    expect(note.status).toBeLessThan(300);
    const noteId = (await prisma.therapistNote.findFirst({
      where: { therapistId: TA, clientId: Y },
    }))!.id;
    const mark = await as(TA).put(`/api/therapy/guide-marks/${yCode}`, {
      address: ADDRESS,
      snapshot: 'текст',
    });
    expect(mark.status).toBeLessThan(300);
    const url = `/api/therapy/guide-marks?address=${encodeURIComponent(ADDRESS)}`;
    expect((await as(TA).get(url)).body.clientCodes).toContain(yCode);

    await prisma.therapyRelation.updateMany({
      where: { therapistId: TA, clientId: Y },
      data: { status: 'ended', endReason: 'client_left' },
    });
    expect((await as(TA).delete(`/api/therapy/notes/${noteId}`)).status).toBe(
      404,
    );
    expect(await prisma.therapistNote.count({ where: { id: noteId } })).toBe(1);
    expect((await as(TA).get(url)).body.clientCodes).not.toContain(yCode);
  });
});
