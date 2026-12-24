// e2e SMOKE: 2fa/disable, 2fa/recovery-codes, unlink/:provider — меняют только
// свой аккаунт; чужие второй фактор и способы входа целы.
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { generateSync } from 'otplib';
import { buildTestApp, TestApp } from './e2e-support/build-test-app';
import { signAccessToken } from './e2e-support/jwt';
import {
  cleanupOwnershipFixtures,
  seedUsers,
} from './e2e-support/cleanup-fixtures';
import { encrypt } from '../src/utils/crypto';
import { newTotpSecret } from '../src/auth/totp-code';
import { newRecoveryCodes } from '../src/auth/totp-recovery';

describe('e2e smoke: 2fa disable/recovery-codes + unlink', () => {
  let app: INestApplication;
  let prisma: TestApp['prisma'];

  const TOTP_A = 7_200_000_000_000_001n;
  const TOTP_B = 7_200_000_000_000_002n;
  const LINK_A = 7_200_000_000_000_003n;
  const LINK_B = 7_200_000_000_000_004n;
  const ALL = [TOTP_A, TOTP_B, LINK_A, LINK_B];
  const secretA = newTotpSecret();
  const secretB = newTotpSecret();

  const dropProviders = () =>
    prisma.authProvider.deleteMany({ where: { userId: { in: ALL } } });

  beforeAll(async () => {
    ({ app, prisma } = await buildTestApp());
    await dropProviders();
    await cleanupOwnershipFixtures(prisma, ALL);
    await seedUsers(prisma, ALL);
    for (const [id, secret] of [
      [TOTP_A, secretA],
      [TOTP_B, secretB],
    ] as const) {
      await prisma.user.update({
        where: { id },
        data: {
          totpSecret: encrypt(secret),
          totpEnabledAt: new Date(),
          totpRecoveryCodes: newRecoveryCodes().stored,
        },
      });
    }
    for (const userId of [LINK_A, LINK_B]) {
      for (const provider of ['vk', 'yandex']) {
        await prisma.authProvider.create({
          data: { userId, provider, providerId: `${provider}-${userId}` },
        });
      }
    }
  });

  afterAll(async () => {
    await dropProviders();
    await cleanupOwnershipFixtures(prisma, ALL);
    await app.close();
  });

  const post = (url: string, userId?: bigint, csrf = true) => {
    const req = request(app.getHttpServer()).post(url);
    if (csrf) req.set('x-requested-with', 'XMLHttpRequest');
    if (userId) {
      const token = signAccessToken(userId, process.env.JWT_SECRET as string);
      req.set('Authorization', `Bearer ${token}`);
    }
    return req;
  };
  const totpOf = (id: bigint) =>
    prisma.user.findUnique({
      where: { id },
      select: { totpEnabledAt: true, totpRecoveryCodes: true },
    });
  const providersOf = async (userId: bigint) =>
    (await prisma.authProvider.findMany({ where: { userId } }))
      .map((r: { provider: string }) => r.provider)
      .sort();

  it('без Bearer — 401 на каждом маршруте', async () => {
    const results = [
      await post('/api/auth/2fa/disable').send({ code: '123456' }),
      await post('/api/auth/2fa/recovery-codes').send({ code: '123456' }),
      await post(`/api/auth/unlink/${'vk'}`),
    ];
    expect(results.map((r) => r.status)).toEqual([401, 401, 401]);
  });

  // Форму чужой сайт шлёт без preflight: её тело не разбирается вовсе.
  it('2fa: чужая форма без CSRF-заголовка отклоняется', async () => {
    const form = (req: request.Test) =>
      req.type('form').send({ code: generateSync({ secret: secretA }) });
    const off = await form(post('/api/auth/2fa/disable', TOTP_A, false));
    const codes = await form(
      post('/api/auth/2fa/recovery-codes', TOTP_A, false),
    );
    expect([off.status, codes.status]).toEqual([400, 400]);
    expect((await totpOf(TOTP_A))?.totpEnabledAt).not.toBeNull();
  });

  it('recovery-codes: чужой код не подходит, свой меняет только свои', async () => {
    const beforeB = (await totpOf(TOTP_B))?.totpRecoveryCodes;
    const beforeA = (await totpOf(TOTP_A))?.totpRecoveryCodes;
    const foreign = await post('/api/auth/2fa/recovery-codes', TOTP_A).send({
      code: generateSync({ secret: secretB }),
    });
    expect(foreign.status).toBe(401);
    const res = await post('/api/auth/2fa/recovery-codes', TOTP_A).send({
      code: generateSync({ secret: secretA }),
    });
    expect(res.status).toBe(200);
    expect(res.body.recoveryCodes).toHaveLength(10);
    expect((await totpOf(TOTP_A))?.totpRecoveryCodes).not.toEqual(beforeA);
    expect((await totpOf(TOTP_B))?.totpRecoveryCodes).toEqual(beforeB);
  });

  it('disable: выключает только свой второй фактор', async () => {
    const wrong = await post('/api/auth/2fa/disable', TOTP_B).send({
      code: 'ffffffffff',
    });
    expect(wrong.status).toBe(401);
    const res = await post('/api/auth/2fa/disable', TOTP_B).send({
      code: generateSync({ secret: secretB }),
    });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
    expect((await totpOf(TOTP_B))?.totpEnabledAt).toBeNull();
    expect((await totpOf(TOTP_A))?.totpEnabledAt).not.toBeNull();
  });

  it('unlink: снимает только свой способ входа, последний — 409', async () => {
    const res = await post(`/api/auth/unlink/${'yandex'}`, LINK_A);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
    expect(await providersOf(LINK_A)).toEqual(['vk']);
    expect(await providersOf(LINK_B)).toEqual(['vk', 'yandex']);

    const last = await post(`/api/auth/unlink/${'vk'}`, LINK_A);
    expect(last.status).toBe(409);
    expect(await providersOf(LINK_A)).toEqual(['vk']);
    const unknown = await post(`/api/auth/unlink/${'nope'}`, LINK_A);
    expect(unknown.status).toBe(400);
  });

  it('unlink при включённом TOTP без кода — 403', async () => {
    const res = await post(`/api/auth/unlink/${'vk'}`, TOTP_A);
    expect(res.status).toBe(403);
    expect(res.body.reason).toBe('totp_required');
  });
});
