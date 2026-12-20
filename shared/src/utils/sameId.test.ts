import { describe, it, expect } from 'vitest';
import { sameId, parseRouteUserId, idBucket } from './sameId';

describe('sameId', () => {
  it('число и строка с тем же значением — одно и то же', () => {
    expect(sameId(5, '5')).toBe(true);
    expect(sameId('5', 5)).toBe(true);
    expect(sameId(5, 5)).toBe(true);
  });

  it('разные значения — разные', () => {
    expect(sameId(5, 6)).toBe(false);
    expect(sameId('5', '50')).toBe(false);
  });

  // Аудит 2026-10, X-1: Number('1000000000000000123') === Number('1000000000000000124'),
  // а это два разных аккаунта.
  it('веб-id > 2^53 различаются точно', () => {
    expect(Number('1000000000000000123')).toBe(Number('1000000000000000124'));
    expect(sameId('1000000000000000123', '1000000000000000124')).toBe(false);
    expect(sameId('1000000000000000123', '1000000000000000123')).toBe(true);
  });

  it('null/undefined не равны ничему, даже друг другу', () => {
    expect(sameId(null, null)).toBe(false);
    expect(sameId(undefined, undefined)).toBe(false);
    expect(sameId(null, 0)).toBe(false);
    expect(sameId(1, undefined)).toBe(false);
  });
});

describe('parseRouteUserId', () => {
  it('отдаёт строку как есть, без округления', () => {
    expect(parseRouteUserId('42')).toBe('42');
    expect(parseRouteUserId('-3')).toBe('-3');
    expect(parseRouteUserId('1000000000000000123')).toBe('1000000000000000123');
  });

  it('мусор, пустое и отсутствие — null', () => {
    expect(parseRouteUserId('abc')).toBeNull();
    expect(parseRouteUserId('12abc')).toBeNull();
    expect(parseRouteUserId('1e18')).toBeNull();
    expect(parseRouteUserId('')).toBeNull();
    expect(parseRouteUserId(undefined)).toBeNull();
  });
});

describe('idBucket', () => {
  it('стабилен и укладывается в 0..n-1', () => {
    const codes = ['abcdefgh', 'ghjkmnpq', 'qrsabcde', 'mnpqrsab'];
    for (const c of codes) {
      expect(idBucket(c, 6)).toBe(idBucket(c, 6));
      expect(idBucket(c, 6)).toBeGreaterThanOrEqual(0);
      expect(idBucket(c, 6)).toBeLessThan(6);
    }
  });

  it('разные коды раскладываются не в одну корзину', () => {
    const buckets = new Set(
      ['abcdefgh', 'ghjkmnpq', 'qrsabcde', 'mnpqrsab', 'hjkmnpqr'].map((c) =>
        idBucket(c, 6),
      ),
    );
    expect(buckets.size).toBeGreaterThan(1);
  });
});
