// Сверки кода карточки (№4, Т8): формат кода — как у фронта и как его ставит
// Postgres; каждая ручка с id клиента стоит за ClientRefGuard, иначе код в ней
// падает 400, а фронт на коде получает «Клиент не найден».
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { CLIENT_CODE_RE } from './client-ref';

const ROOT = join(__dirname, '../..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');

describe('код карточки: сверка с фронтом и схемой', () => {
  it('регэксп кода — тот же, что в shared/src/utils/clientRef.ts', () => {
    const src = read('shared/src/utils/clientRef.ts');
    const m = /export const CLIENT_CODE_RE = (\/.+\/);/.exec(src);
    expect(m?.[1]).toBe(String(CLIENT_CODE_RE));
  });

  it('любой код из дефолта urlCode в schema.prisma проходит регэксп', () => {
    const schema = read('prisma/schema.prisma');
    const line = schema.split('\n').find((l) => /^\s*urlCode\s/.test(l)) ?? '';
    const to = /'0123456789'::text, '([a-z]{10})'::text/.exec(line)?.[1];
    expect(to).toHaveLength(10);
    // left(uuid, 8): шестнадцатеричные буквы и цифры, цифры заменены на `to`.
    for (const ch of `abcdef${to}`)
      expect(CLIENT_CODE_RE.test(ch.repeat(8))).toBe(true);
    expect(CLIENT_CODE_RE.test('1234abcd')).toBe(false);
  });
});

describe('ClientRefGuard: стоит на каждом контроллере с id клиента', () => {
  const dirs = ['src/therapy', 'src/api'];
  const controllers = dirs.flatMap((d) =>
    readdirSync(join(ROOT, d))
      .filter((f) => f.endsWith('.controller.ts'))
      .map((f) => `${d}/${f}`),
  );

  it.each(controllers)('%s', (path) => {
    const src = read(path).replace(/^\s*\/\/.*$/gm, '');
    const takesClient = /['/]:clientId\b|parseClientId\b/.test(src);
    const guarded =
      /@UseGuards\(TelegramAuthGuard, (Former)?ClientRefGuard\)/.test(src);
    expect({ path, guarded: takesClient ? guarded : true }).toEqual({
      path,
      guarded: true,
    });
  });
});
