import { readFileSync } from 'fs';
import { join } from 'path';
import { UnauthorizedException } from '@nestjs/common';
import { parseVkToken, parseVkUserInfo, readVkJson } from './vk-response';

const fixture = (name: string): Record<string, unknown> =>
  JSON.parse(
    readFileSync(
      join(__dirname, '../../../test/fixtures/recorded', name),
      'utf8',
    ),
  ) as Record<string, unknown>;

const OK = { ok: true, status: 200 };
const success = fixture('vk-id-token.json');

describe('parseVkToken', () => {
  it('успех по фикстуре: id строкой, почты в ответе нет', () => {
    expect(parseVkToken(OK, success)).toEqual({
      accessToken: 'REDACTED-access-token',
      providerId: '1234567890',
    });
  });

  it('записанный отказ (HTTP 200) → только код, без error_description', () => {
    expect(() => parseVkToken(OK, fixture('vk-id-token-error.json'))).toThrow(
      /^VK token error: invalid_request \(HTTP 200\)$/,
    );
  });

  it('не-JSON → аккуратный отказ, текст разбора наружу не идёт', async () => {
    const res = new Response('<html>secret</html>', { status: 502 });
    const body = await readVkJson(res);
    expect(() => parseVkToken(res, body)).toThrow(
      /^VK token error: unknown \(HTTP 502\)$/,
    );
  });

  it.each([null, 'мусор', 42, []])('мусор вместо объекта: %p', (body) => {
    expect(() => parseVkToken(OK, body)).toThrow(UnauthorizedException);
  });

  it.each([undefined, null, 0, -5, 1.5, true, {}, [7], '', 'abc', '12a'])(
    'нет user_id или он не того вида: %p',
    (user_id) => {
      expect(() => parseVkToken(OK, { ...success, user_id })).toThrow(
        'bad_user_id',
      );
    },
  );

  it('user_id строкой из цифр принимается', () => {
    expect(parseVkToken(OK, { ...success, user_id: '77' }).providerId).toBe(
      '77',
    );
  });
});

describe('parseVkUserInfo', () => {
  it('из ответа user_info берёт имя и почту', () => {
    expect(parseVkUserInfo(fixture('vk-id-user-info.json'))).toEqual({
      displayName: 'Иван',
      email: 'user@example.com',
    });
  });

  it.each([123, {}, '', 'не почта', 'a@b', `${'a'.repeat(260)}@x.ru`])(
    'кривой email отбрасывается, вход не срывается: %p',
    (email) => {
      expect(parseVkUserInfo({ user: { email } }).email).toBeUndefined();
    },
  );

  it('берёт только строковое first_name', () => {
    expect(
      parseVkUserInfo({ user: { first_name: ' Анна ' } }).displayName,
    ).toBe('Анна');
    expect(
      parseVkUserInfo({ user: { first_name: 5 } }).displayName,
    ).toBeUndefined();
    expect(parseVkUserInfo(null)).toEqual({});
  });
});
