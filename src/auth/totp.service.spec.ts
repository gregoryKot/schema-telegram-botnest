// Этап 1 плана покрытия (TEST_COVERAGE_PLAN.md), п.6: TotpService — 2FA
// поверх Telegram/Google/VK-логина. До этого спека enroll/verify/disable
// не проверялись вообще, а именно здесь живёт «окно» доверия ко времени
// клиента и одноразовость recovery-кодов — баг тут либо пускает чужого,
// либо навсегда запирает владельца аккаунта.
//
// ENCRYPTION_KEY выставляется ДО импорта TotpService: при commonjs-сборке
// (ts-jest) top-level statements выполняются в текстовом порядке файла, а
// не как «hoisted» ESM-импорты, поэтому src/utils/crypto.ts успевает
// прочитать ключ из process.env при первом require. Так секрет реально
// шифруется (не passthrough дев-режима), и мы можем проверить и сам факт
// шифрования, и корректный roundtrip через ту же (некэшированную повторно)
// копию crypto.ts, что использует сервис.
process.env.ENCRYPTION_KEY = 'aa'.repeat(32);
process.env.ENCRYPTION_KEY_OLD = '';

import {
  BadRequestException,
  ConflictException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { generateSync } from 'otplib';
import * as totpCode from './totp-code';
import { TOTP_OPTIONS } from './totp-code';
import { TotpService } from './totp.service';
import * as cryptoUtils from '../utils/crypto';
import { decrypt, encrypt } from '../utils/crypto';

const USER_ID = 42n;
const FIXED_TIME = new Date('2026-07-16T12:00:00.000Z').getTime();

// Код текущего шага — с теми же guardrails, что у сервиса (иначе otplib 13
// отказался бы генерировать для 10-байтового секрета). Время — из Date.now().
const codeFor = (secret: string): string =>
  generateSync({ secret, guardrails: TOTP_OPTIONS.guardrails });

// Секрет enroll закреплён: со случайным шестизначный код шага вне окна изредка
// совпадает с кодом шага в окне (три кода из 10⁶), и «вне окна — отвергается»
// краснел. Коды этого секрета в шагах −4…+4 от FIXED_TIME различны — тест ниже.
const PINNED_SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP';

function makeFakePrisma(seed: Record<string, Record<string, unknown>> = {}) {
  const users = new Map<string, Record<string, unknown>>(Object.entries(seed));
  return {
    users,
    // Включение 2FA гасит чужие сессии (S12): сессий в этих тестах нет —
    // отзывать нечего, проверка отзыва — в totp-attempts.spec.ts.
    webSession: {
      findUnique: jest.fn(() => Promise.resolve(null)),
      updateMany: jest.fn(() => Promise.resolve({ count: 0 })),
    },
    user: {
      // Как Prisma: с select в ответе только выбранные поля.
      findUnique: jest.fn(
        ({
          where: { id },
          select,
        }: {
          where: { id: bigint };
          select?: Record<string, boolean>;
        }) => {
          const row = users.get(id.toString());
          if (!row) return Promise.resolve(null);
          if (!select) return Promise.resolve({ ...row });
          const keys = Object.keys(select).filter((k) => select[k]);
          return Promise.resolve(
            Object.fromEntries(keys.map((k) => [k, row[k]])),
          );
        },
      ),
      update: jest.fn(
        ({
          where: { id },
          data,
        }: {
          where: { id: bigint };
          data: Record<string, unknown>;
        }) => {
          const key = id.toString();
          const next = { ...(users.get(key) ?? {}), ...data };
          users.set(key, next);
          return Promise.resolve({ ...next });
        },
      ),
      // CAS-фильтры (updateMany). Фейк применяет ту же семантику, что сервис, и
      // возвращает count — тест судит по РЕЗУЛЬТАТУ (принят/отвергнут), а не по
      // форме вызова. Два вида CAS:
      //  • L2 (анти-реплей TOTP): id + OR[totpLastStep null | lt step];
      //  • F1 (погашение recovery-кода): id + totpRecoveryCodes.equals(старый
      //    блоб) — как jsonb-равенство в Postgres, совпадает только пока блоб не
      //    изменился (проигравший гонку получает count=0).
      updateMany: jest.fn(
        ({
          where,
          data,
        }: {
          where: {
            id: bigint;
            OR?: { totpLastStep: null | { lt: number } }[];
            totpRecoveryCodes?: { equals: unknown };
          };
          data: Record<string, unknown>;
        }) => {
          const key = where.id.toString();
          const row = users.get(key);
          if (!row) return Promise.resolve({ count: 0 });
          if (where.OR) {
            const cur = row.totpLastStep as number | null | undefined;
            const matches = where.OR.some((c) =>
              c.totpLastStep === null
                ? cur == null
                : typeof cur === 'number' && cur < c.totpLastStep.lt,
            );
            if (!matches) return Promise.resolve({ count: 0 });
          }
          if (
            where.totpRecoveryCodes &&
            row.totpRecoveryCodes !== where.totpRecoveryCodes.equals
          ) {
            return Promise.resolve({ count: 0 });
          }
          users.set(key, { ...row, ...data });
          return Promise.resolve({ count: 1 });
        },
      ),
    },
  };
}

// Счётчик неудач на аккаунт (S11) — свой спек; здесь пауза не наступает.
function noLock() {
  return {
    lockedFor: jest.fn().mockResolvedValue(0),
    recordFailure: jest.fn().mockResolvedValue(undefined),
  } as never;
}

function extractSecret(otpauthUrl: string): string {
  const secret = new URL(otpauthUrl).searchParams.get('secret');
  if (!secret) throw new Error('otpauth URL без secret');
  return secret;
}

// Проводит юзера через enroll (startSetup+confirmSetup) и возвращает секрет
// + сервис уже во «включённом» состоянии — общая подготовка для тестов
// verify/disable/regenerate.
async function enroll(prisma: ReturnType<typeof makeFakePrisma>) {
  const service = new TotpService(prisma as never, noLock());
  // Включение — за три шага до FIXED_TIME: confirmSetup пишет totpLastStep
  // (анти-повтор), и код его шага verifyCode больше не примет. Тесты ниже
  // меряют вход в FIXED_TIME и соседних шагах — они должны быть «после».
  jest.spyOn(totpCode, 'newTotpSecret').mockReturnValueOnce(PINNED_SECRET);
  dateNowSpy.mockReturnValue(FIXED_TIME - 90_000);
  const { otpauthUrl } = await service.startSetup(USER_ID, 'user@test');
  const secret = extractSecret(otpauthUrl);
  const code = codeFor(secret);
  const { recoveryCodes } = await service.confirmSetup(USER_ID, code);
  dateNowSpy.mockReturnValue(FIXED_TIME);
  return { service, secret, recoveryCodes };
}

// Мокаем только Date.now (не jest.useFakeTimers): QRCode.toDataURL внутри
// startSetup — настоящая асинхронная работа на реальных таймерах/microtasks,
// а полный fake-timers режим вешает её навечно (ни один pending-таймер не
// продвигается сам по себе). otplib читает время исключительно через
// Date.now(), так что для TOTP-детерминизма этого мока достаточно.
let dateNowSpy: jest.SpiedFunction<typeof Date.now>;

beforeEach(() => {
  dateNowSpy = jest.spyOn(Date, 'now').mockReturnValue(FIXED_TIME);
});

afterEach(() => {
  dateNowSpy.mockRestore();
});

describe('TotpService — setup', () => {
  it('startSetup шифрует секрет перед записью и не включает 2FA сразу', async () => {
    const prisma = makeFakePrisma();
    const service = new TotpService(prisma as never, noLock());
    const { otpauthUrl, qrDataUrl } = await service.startSetup(
      USER_ID,
      'user@test',
    );
    const secret = extractSecret(otpauthUrl);

    const stored = prisma.users.get(USER_ID.toString())!;
    expect(stored.totpEnabledAt).toBeNull();
    expect(stored.totpSecret).not.toBe(secret); // не голый plaintext
    expect(decrypt(stored.totpSecret as string)).toBe(secret); // но расшифровывается обратно
    expect(qrDataUrl).toMatch(/^data:image\/png;base64,/);
  });

  it('повторный startSetup при уже включённой 2FA → ConflictException', async () => {
    const prisma = makeFakePrisma({
      [USER_ID.toString()]: { totpEnabledAt: new Date() },
    });
    const service = new TotpService(prisma as never, noLock());
    await expect(service.startSetup(USER_ID, 'user@test')).rejects.toThrow(
      ConflictException,
    );
  });

  it('confirmSetup с верным кодом включает 2FA и выдаёт 10 уникальных recovery-кодов', async () => {
    const prisma = makeFakePrisma();
    const { recoveryCodes } = await enroll(prisma);

    expect(recoveryCodes).toHaveLength(10);
    expect(new Set(recoveryCodes).size).toBe(10);
    for (const c of recoveryCodes) expect(c).toMatch(/^[0-9a-f]{10}$/);

    const stored = prisma.users.get(USER_ID.toString())!;
    expect(stored.totpEnabledAt).toBeInstanceOf(Date);
  });

  it('confirmSetup с неверным кодом → UnauthorizedException, 2FA не включается', async () => {
    const prisma = makeFakePrisma();
    const service = new TotpService(prisma as never, noLock());
    const { otpauthUrl } = await service.startSetup(USER_ID, 'user@test');
    const secret = extractSecret(otpauthUrl);
    const wrong = String((Number(codeFor(secret)) + 1) % 1e6).padStart(6, '0');

    await expect(service.confirmSetup(USER_ID, wrong)).rejects.toThrow(
      UnauthorizedException,
    );
    // startSetup уже записал totpEnabledAt: null (черновик до подтверждения) —
    // неверный код confirmSetup не должен превратить его в дату.
    expect(prisma.users.get(USER_ID.toString())!.totpEnabledAt).toBeNull();
  });

  it('confirmSetup без предварительного startSetup → BadRequestException', async () => {
    const prisma = makeFakePrisma();
    const service = new TotpService(prisma as never, noLock());
    await expect(service.confirmSetup(USER_ID, '123456')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('повторный confirmSetup на уже включённой 2FA → ConflictException', async () => {
    const prisma = makeFakePrisma();
    const { service, secret } = await enroll(prisma);
    const code = codeFor(secret);
    await expect(service.confirmSetup(USER_ID, code)).rejects.toThrow(
      ConflictException,
    );
  });
});

describe('TotpService — verifyCode', () => {
  // Находка при переезде на otplib 13 (2026-11-08): confirmSetup не писал
  // totpLastStep, и код включения ещё ~90 с проходил verifyCode (вход, step-up).
  it('код, которым включили 2FA, второй раз не принимается (replay, L2)', async () => {
    const prisma = makeFakePrisma();
    const service = new TotpService(prisma as never, noLock());
    const { otpauthUrl } = await service.startSetup(USER_ID, 'user@test');
    const code = codeFor(extractSecret(otpauthUrl));
    await service.confirmSetup(USER_ID, code);

    expect(await service.verifyCode(USER_ID, code)).toBe(false);
  });

  it('верный текущий TOTP-код → true', async () => {
    const prisma = makeFakePrisma();
    const { service, secret } = await enroll(prisma);
    expect(await service.verifyCode(USER_ID, codeFor(secret))).toBe(true);
  });

  it('неверный код (не TOTP и не recovery) → false', async () => {
    const prisma = makeFakePrisma();
    const { service } = await enroll(prisma);
    expect(await service.verifyCode(USER_ID, '000000')).toBe(false);
  });

  it('окно ±1 шаг (30с дрейфа часов клиента) — код с предыдущего шага принят', async () => {
    const prisma = makeFakePrisma();
    const { service, secret } = await enroll(prisma);

    dateNowSpy.mockReturnValue(FIXED_TIME - 30_000);
    const staleStepCode = codeFor(secret);
    dateNowSpy.mockReturnValue(FIXED_TIME);

    expect(await service.verifyCode(USER_ID, staleStepCode)).toBe(true);
  });

  it('код за пределами окна (двух шагов назад) отвергается', async () => {
    const prisma = makeFakePrisma();
    const { service, secret } = await enroll(prisma);

    dateNowSpy.mockReturnValue(FIXED_TIME - 90_000);
    const farCode = codeFor(secret);
    dateNowSpy.mockReturnValue(FIXED_TIME);

    expect(await service.verifyCode(USER_ID, farCode)).toBe(false);
  });

  it('окно ±1 шаг в обе стороны — код следующего шага (часы клиента спешат) принят', async () => {
    const prisma = makeFakePrisma();
    const { service, secret } = await enroll(prisma);

    dateNowSpy.mockReturnValue(FIXED_TIME + 30_000);
    const aheadCode = codeFor(secret);
    dateNowSpy.mockReturnValue(FIXED_TIME);

    expect(await service.verifyCode(USER_ID, aheadCode)).toBe(true);
  });

  it('у закреплённого секрета коды соседних шагов различны — совпадение не подменит исход', async () => {
    const { secret } = await enroll(makeFakePrisma());
    expect(secret).toBe(PINNED_SECRET);
    const codes = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((step) => {
      dateNowSpy.mockReturnValue(FIXED_TIME + step * 30_000);
      return codeFor(secret);
    });
    expect(new Set(codes).size).toBe(codes.length);
  });

  it.each([-60_000, 60_000])(
    'код за два шага (%i мс) уже вне окна — отвергается',
    async (shift) => {
      const prisma = makeFakePrisma();
      const { service, secret } = await enroll(prisma);

      dateNowSpy.mockReturnValue(FIXED_TIME + shift);
      const outside = codeFor(secret);
      dateNowSpy.mockReturnValue(FIXED_TIME);

      expect(await service.verifyCode(USER_ID, outside)).toBe(false);
    },
  );

  it('2FA не включена (нет totpEnabledAt) → всегда false, даже если код бы совпал', async () => {
    const prisma = makeFakePrisma();
    const service = new TotpService(prisma as never, noLock());
    const { otpauthUrl } = await service.startSetup(USER_ID, 'user@test'); // enabled=null
    const secret = extractSecret(otpauthUrl);
    expect(await service.verifyCode(USER_ID, codeFor(secret))).toBe(false);
  });

  it('тот же TOTP-код не принимается дважды в пределах окна (replay, L2)', async () => {
    const prisma = makeFakePrisma();
    const { service, secret } = await enroll(prisma);
    const code = codeFor(secret);

    expect(await service.verifyCode(USER_ID, code)).toBe(true); // первый раз
    expect(await service.verifyCode(USER_ID, code)).toBe(false); // реплей того же шага
  });

  it('код следующего шага принимается после предыдущего (анти-реплей не ложит валидный вход)', async () => {
    const prisma = makeFakePrisma();
    const { service, secret } = await enroll(prisma);

    expect(await service.verifyCode(USER_ID, codeFor(secret))).toBe(true);

    // Время ушло на шаг вперёд — код нового шага обязан пройти.
    dateNowSpy.mockReturnValue(FIXED_TIME + 30_000);
    expect(await service.verifyCode(USER_ID, codeFor(secret))).toBe(true);
  });

  it('recovery-код принимается один раз — повторное использование отвергается (защита от replay)', async () => {
    const prisma = makeFakePrisma();
    const { service, recoveryCodes } = await enroll(prisma);
    const code = recoveryCodes[0];

    expect(await service.verifyCode(USER_ID, code)).toBe(true);
    expect(await service.verifyCode(USER_ID, code)).toBe(false); // повторно — уже потрачен

    const status = await service.getStatus(USER_ID);
    expect(status.recoveryCodesLeft).toBe(9);
  });

  it('recovery-код регистронезависим и с обрезкой пробелов', async () => {
    const prisma = makeFakePrisma();
    const { service, recoveryCodes } = await enroll(prisma);
    const padded = `  ${recoveryCodes[0].toUpperCase()}  `;
    expect(await service.verifyCode(USER_ID, padded)).toBe(true);
  });

  it('гонка: один recovery-код, поданный конкурентно дважды, гасится РОВНО один раз (F1, атомарный CAS)', async () => {
    const prisma = makeFakePrisma();
    const { service, recoveryCodes } = await enroll(prisma);
    const code = recoveryCodes[0];

    // Два параллельных запроса с ОДНИМ и тем же recovery-кодом. В фейке (как на
    // реальной БД) findUnique обоих резолвится раньше любого updateMany, значит
    // оба читают блоб ДО того, как кто-то запишет остаток — точная модель гонки.
    // Неатомарный read→update пустил бы оба (двойное списание одноразового
    // кода); CAS по блобу обязан пустить ровно один.
    const [a, b] = await Promise.all([
      service.verifyCode(USER_ID, code),
      service.verifyCode(USER_ID, code),
    ]);
    expect([a, b].filter(Boolean)).toHaveLength(1);

    // Код списан один раз: остаётся 9, повторно уже не принимается.
    expect((await service.getStatus(USER_ID)).recoveryCodesLeft).toBe(9);
    expect(await service.verifyCode(USER_ID, code)).toBe(false);
  });
});

describe('TotpService — disable', () => {
  it('верный код отключает 2FA и стирает секрет/recovery-коды', async () => {
    const prisma = makeFakePrisma();
    const { service, secret } = await enroll(prisma);
    await service.disable(USER_ID, codeFor(secret));

    const stored = prisma.users.get(USER_ID.toString())!;
    expect(stored.totpSecret).toBeNull();
    expect(stored.totpEnabledAt).toBeNull();
    expect(stored.totpRecoveryCodes).toEqual([]);
    expect(await service.isEnabled(USER_ID)).toBe(false);
  });

  it('неверный код при disable → UnauthorizedException, 2FA остаётся включённой', async () => {
    const prisma = makeFakePrisma();
    const { service } = await enroll(prisma);
    await expect(service.disable(USER_ID, '000000')).rejects.toThrow(
      UnauthorizedException,
    );
    expect(await service.isEnabled(USER_ID)).toBe(true);
  });
});

describe('TotpService — regenerateRecoveryCodes', () => {
  it('верный код выдаёт новый набор и инвалидирует старые коды', async () => {
    const prisma = makeFakePrisma();
    const { service, recoveryCodes: oldCodes } = await enroll(prisma);

    const { recoveryCodes: newCodes } = await service.regenerateRecoveryCodes(
      USER_ID,
      oldCodes[0],
    );

    expect(newCodes).toHaveLength(10);
    // старый набор целиком заменён — даже неиспользованный старый код мёртв
    expect(await service.verifyCode(USER_ID, oldCodes[1])).toBe(false);
    expect(await service.verifyCode(USER_ID, newCodes[0])).toBe(true);
  });

  it('неверный код при regenerate → UnauthorizedException, старые коды живы', async () => {
    const prisma = makeFakePrisma();
    const { service, recoveryCodes } = await enroll(prisma);
    await expect(
      service.regenerateRecoveryCodes(USER_ID, '000000'),
    ).rejects.toThrow(UnauthorizedException);
    expect(await service.verifyCode(USER_ID, recoveryCodes[0])).toBe(true);
  });
});

describe('TotpService — isEnabled / getStatus', () => {
  it('до enroll: isEnabled=false, getStatus={enabled:false, recoveryCodesLeft:0}', async () => {
    const prisma = makeFakePrisma();
    const service = new TotpService(prisma as never, noLock());
    expect(await service.isEnabled(USER_ID)).toBe(false);
    expect(await service.getStatus(USER_ID)).toEqual({
      enabled: false,
      recoveryCodesLeft: 0,
    });
  });

  it('после enroll: isEnabled=true, recoveryCodesLeft=10', async () => {
    const prisma = makeFakePrisma();
    const { service } = await enroll(prisma);
    expect(await service.isEnabled(USER_ID)).toBe(true);
    expect(await service.getStatus(USER_ID)).toEqual({
      enabled: true,
      recoveryCodesLeft: 10,
    });
  });
});

// Переезд otplib 12 → 13 (бот-PR #858 делал голый bump). otplib 12 выдавал
// секреты по 10 байт; 13-я по умолчанию требует от 16 и бросает
// SecretTooShortError — все, кто включил 2FA до переезда, потеряли бы вход.
// Эталон снят otplib 12.0.1 до его удаления: authenticator.generate(
// LEGACY_SECRET) при Date.now() = LEGACY_TIME, ±30 с — соседние шаги.
const LEGACY_SECRET = 'JBSWY3DPEHPK3PXP';
const LEGACY_TIME = Date.UTC(2026, 0, 15, 12, 0, 0);
const LEGACY_CODE = '738134';
const LEGACY_PREV = '837587';
const LEGACY_NEXT = '504584';

function legacyUser(enabled: boolean) {
  return makeFakePrisma({
    [USER_ID.toString()]: {
      totpSecret: encrypt(LEGACY_SECRET),
      totpEnabledAt: enabled ? new Date(LEGACY_TIME) : null,
      totpRecoveryCodes: [],
      totpLastStep: null,
    },
  });
}

describe('TotpService — секрет otplib 12 после переезда на otplib 13', () => {
  beforeEach(() => dateNowSpy.mockReturnValue(LEGACY_TIME));

  it('confirmSetup принимает эталонный код otplib 12 для 10-байтового секрета', async () => {
    const service = new TotpService(legacyUser(false) as never, noLock());
    const { recoveryCodes } = await service.confirmSetup(USER_ID, LEGACY_CODE);
    expect(recoveryCodes).toHaveLength(10);
  });

  it('verifyCode принимает эталонный код otplib 12 — вход со старым секретом жив', async () => {
    const service = new TotpService(legacyUser(true) as never, noLock());
    expect(await service.verifyCode(USER_ID, LEGACY_CODE)).toBe(true);
  });

  it('окно как в otplib 12: эталонные коды соседних шагов принимаются', async () => {
    const service = new TotpService(legacyUser(true) as never, noLock());
    expect(await service.verifyCode(USER_ID, LEGACY_PREV)).toBe(true);
    expect(await service.verifyCode(USER_ID, LEGACY_NEXT)).toBe(true);
  });

  it('код, выпущенный с guardrails сервиса, совпадает с эталоном otplib 12', () => {
    expect(codeFor(LEGACY_SECRET)).toBe(LEGACY_CODE);
  });
});

// otplib 13 бросает на токене не из шести цифр и на битом секрете, а DTO
// пропускает 6–10 символов любого вида (резервный код тоже идёт через
// проверку TOTP первым). Без своей проверки формата и try/catch — 500 вместо
// «код неверный» и промах мимо счётчика неудач (S11).
describe('TotpService — код не того формата, битый секрет', () => {
  const BAD = ['abcdef', '12345', '', '1234567', '12 456'];

  function spyAttempts() {
    return {
      lockedFor: jest.fn().mockResolvedValue(0),
      recordFailure: jest.fn().mockResolvedValue(undefined),
    };
  }

  it.each(BAD)(
    'verifyCode(%j) → false без исключения, промах засчитан',
    async (code) => {
      const prisma = makeFakePrisma();
      await enroll(prisma);
      const attempts = spyAttempts();
      const service = new TotpService(prisma as never, attempts as never);

      await expect(service.verifyCode(USER_ID, code)).resolves.toBe(false);
      expect(attempts.recordFailure).toHaveBeenCalledWith(USER_ID);
    },
  );

  it.each(BAD)(
    'confirmSetup(%j) → UnauthorizedException, не 500',
    async (code) => {
      const prisma = makeFakePrisma();
      const service = new TotpService(prisma as never, noLock());
      await service.startSetup(USER_ID, 'user@test');

      await expect(service.confirmSetup(USER_ID, code)).rejects.toThrow(
        UnauthorizedException,
      );
    },
  );

  it('битый секрет в БД → verifyCode false и error в лог, не исключение', async () => {
    const prisma = makeFakePrisma({
      [USER_ID.toString()]: {
        totpSecret: encrypt('not base32!!'),
        totpEnabledAt: new Date(FIXED_TIME),
        totpRecoveryCodes: [],
      },
    });
    const attempts = spyAttempts();
    const service = new TotpService(prisma as never, attempts as never);
    const logged = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);

    await expect(service.verifyCode(USER_ID, '123456')).resolves.toBe(false);
    expect(logged).toHaveBeenCalledWith(
      expect.stringMatching(/otplib/),
      expect.any(String),
    );
    // Первый аргумент уходит в DM владельцу (D1): текст otplib цитирует
    // символы секрета («Unknown letter …») — ему место только во втором.
    const alertLine = logged.mock.calls[0][0] as string;
    expect(alertLine).not.toMatch(/letter|base32|allowed/i);
    expect(attempts.recordFailure).toHaveBeenCalledWith(USER_ID);
    logged.mockRestore();
  });
});

// Код из буфера обмена приходит с пробелами по краям; аккаунта может не быть
// (удалён между вызовами); шифрование недоступно — секрет не пишется вовсе.
describe('TotpService — края ввода и состояния', () => {
  it('TOTP-код с пробелами по краям принимается и при входе, и при включении', async () => {
    const prisma = makeFakePrisma();
    const service = new TotpService(prisma as never, noLock());
    dateNowSpy.mockReturnValue(FIXED_TIME - 90_000);
    const { otpauthUrl } = await service.startSetup(USER_ID, 'user@test');
    const secret = extractSecret(otpauthUrl);
    await service.confirmSetup(USER_ID, ` ${codeFor(secret)} `);
    dateNowSpy.mockReturnValue(FIXED_TIME);
    expect(await service.verifyCode(USER_ID, `\t${codeFor(secret)} `)).toBe(
      true,
    );
  });

  it('аккаунта нет → verifyCode false без промаха в счётчик, 2FA выключена', async () => {
    const prisma = makeFakePrisma();
    const attempts = {
      lockedFor: jest.fn().mockResolvedValue(0),
      recordFailure: jest.fn(),
    };
    const service = new TotpService(prisma as never, attempts as never);
    expect(await service.verifyCode(USER_ID, '123456')).toBe(false);
    expect(attempts.recordFailure).not.toHaveBeenCalled();
    expect(await service.isEnabled(USER_ID)).toBe(false);
  });

  it('шифрование недоступно → startSetup отказывает и ничего не пишет', async () => {
    const prisma = makeFakePrisma();
    const service = new TotpService(prisma as never, noLock());
    jest.spyOn(cryptoUtils, 'encrypt').mockReturnValueOnce(null);
    await expect(service.startSetup(USER_ID, 'user@test')).rejects.toThrow(
      /Encryption unavailable/,
    );
    expect(prisma.user.update).not.toHaveBeenCalled();
    jest.restoreAllMocks();
    dateNowSpy = jest.spyOn(Date, 'now').mockReturnValue(FIXED_TIME);
  });
});
