// Сверка (правило №4): длина кода приглашения на бэкенде (INVITE_CODE_LENGTH,
// по ней генерируется код) и на фронтах (THERAPY_INVITE_CODE_LENGTH в
// shared/src/therapy/inviteCode.ts, по ней режется ввод в «Мой терапевт»).
// Инцидент 2026-10-26: сервер выдавал 12 знаков, поле ввода пускало 8, и
// подключиться по коду не мог никто — два места знали одно правило порознь.
// Бэкенд shared не импортирует, поэтому константа читается из файла.
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  createTherapyInvite,
  INVITE_CODE_LENGTH,
  INVITE_TTL_MS,
  joinTherapyAsClient,
} from './therapy-invite';
import { PAIR_INVITE_TTL_MS } from '../bot/pairs.service';
import { makeRelationPrismaMock, type Rel } from './therapy.test-helpers';
import type { PrismaService } from '../prisma/prisma.service';

jest.mock('../telegram/telegram.constants', () => ({
  ...jest.requireActual('../telegram/telegram.constants'),
  BOT_USERNAME: 'SchemeHappensBot',
}));

const SHARED = join(__dirname, '..', '..', 'shared', 'src');

function sharedConst(name: string, file = 'therapy/inviteCode.ts'): string {
  const m = new RegExp(`^export const ${name} = (.+);$`, 'm').exec(
    readFileSync(join(SHARED, file), 'utf8'),
  );
  if (!m) throw new Error(`${name} не найдена в ${file}`);
  return m[1];
}

describe('код приглашения: бэкенд ↔ поле ввода фронтов', () => {
  it('длина кода в shared совпадает с бэкендом', () => {
    expect(Number(sharedConst('THERAPY_INVITE_CODE_LENGTH'))).toBe(
      INVITE_CODE_LENGTH,
    );
  });

  // Клиент хранит приглашение без ответа, пока сервер ещё примет код.
  it('срок ждущего приглашения на фронте равен сроку кода терапевта и пары', () => {
    const product = sharedConst(
      'PENDING_INVITE_TTL_MS',
      'host/pendingLaunch.ts',
    )
      .split('*')
      .reduce((acc, n) => acc * Number(n.trim().replace(/_/g, '')), 1);
    expect(product).toBe(INVITE_TTL_MS);
    expect(product).toBe(PAIR_INVITE_TTL_MS);
  });

  it('пример в поле ввода — той же длины и того же алфавита, что настоящий код', () => {
    const placeholder = JSON.parse(
      sharedConst('THERAPY_INVITE_CODE_PLACEHOLDER').replace(/'/g, '"'),
    ) as string;
    expect(placeholder).toMatch(
      new RegExp(`^[0-9A-F]{${INVITE_CODE_LENGTH}}$`),
    );
  });

  it('выданный код ровно этой длины, hex в верхнем регистре — и им подключаются', async () => {
    const rels: Rel[] = [];
    const mock = makeRelationPrismaMock(rels);
    const prisma = Object.assign(mock, {
      $transaction: (fn: (tx: unknown) => unknown) => fn(prisma),
      $executeRaw: async () => 0,
    }) as unknown as PrismaService;
    for (let i = 0; i < 10; i++) {
      const { code } = await createTherapyInvite(prisma, 100n);
      expect(code).toMatch(new RegExp(`^[0-9A-F]{${INVITE_CODE_LENGTH}}$`));
    }
    // Клиент вводит код так, как его увидел (строчными, с пробелами по краям).
    const { code } = await createTherapyInvite(prisma, 100n);
    await expect(
      joinTherapyAsClient(prisma, 555n, `  ${code.toLowerCase()} `),
    ).resolves.toBe(true);
  });
});
