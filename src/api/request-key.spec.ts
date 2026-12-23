import { readFileSync } from 'fs';
import { join } from 'path';
import { corsOptions } from '../infra/cors-options';
import { readRequestKey, REQUEST_KEY_HEADER } from './request-key';

describe('readRequestKey', () => {
  it('имя заголовка одно у сайта, сервера и CORS', () => {
    const site = readFileSync(
      join(__dirname, '../../shared/src/api/requestKey.ts'),
      'utf8',
    );
    const [, name] = /REQUEST_KEY_HEADER = '([^']+)'/.exec(site) ?? [];
    expect(name?.toLowerCase()).toBe(REQUEST_KEY_HEADER);
    expect(corsOptions().allowedHeaders).toContain(REQUEST_KEY_HEADER);
  });

  it('32 hex-знака — ключ (формат сайта держит requestKey.test.ts)', () => {
    expect(readRequestKey('0a'.repeat(16))).toBe('0a'.repeat(16));
  });

  it('негодный ключ — как отсутствие', () => {
    const bad = [undefined, '', 'abc', 'x'.repeat(32), ['a'], 'a'.repeat(33)];
    for (const raw of bad) expect(readRequestKey(raw)).toBeUndefined();
  });
});
