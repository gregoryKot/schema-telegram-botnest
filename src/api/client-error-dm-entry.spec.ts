// Инвариант H0/H6 (client-errors.controller.ts): ручка открыта без входа, и в
// личку владельца не доезжает ни секрет из адреса, ни чужая ссылка, ни
// произвольная простыня текста.
import {
  buildClientErrorDmEntry,
  dmPath,
  dmSafe,
} from './client-error-dm-entry';

const AT = new Date('2026-12-06T09:00:00Z');

describe('dmSafe', () => {
  it('секрет во фрагменте и query срезан, свой хост — только путём', () => {
    const out = dmSafe(
      'boom at https://schemehappens.ru/today?code=123#tgWebAppData=user%3Dsecret',
      200,
    );
    expect(out).not.toMatch(/secret|code=123|schemehappens/);
    expect(out).toContain('/today');
  });

  it('чужая ссылка — заглушкой, голый домен не станет ссылкой', () => {
    const out = dmSafe(
      'Зайдите на https://evil.example/login или evil.com',
      200,
    );
    expect(out).toBe('Зайдите на [чужая ссылка] или evil․com');
  });

  it('переводы строк схлопнуты, длина обрезана', () => {
    const out = dmSafe(`a\n\n1) поддельный пункт\n${'x'.repeat(300)}`, 50);
    expect(out).not.toContain('\n');
    expect(out).toHaveLength(50);
    expect(out.endsWith('…')).toBe(true);
  });

  it('обычный текст без ссылок не меняется', () => {
    expect(dmSafe('custom modes load failed: HTTP 500', 200)).toBe(
      'custom modes load failed: HTTP 500',
    );
  });
});

describe('dmPath', () => {
  it('длинные id и числа в пути — :id, хост и фрагмент срезаны', () => {
    expect(
      dmPath('https://schemehappens.ru/booking/paid/AbCdEf0123456789xyz#x=1'),
    ).toBe('/booking/paid/:id');
    expect(dmPath('/cabinet/clients/123456')).toBe('/cabinet/clients/:id');
    expect(dmPath('/today')).toBe('/today');
  });

  it('чужой хост и пусто', () => {
    expect(dmPath('https://evil.example/x')).toBe('[чужой адрес]');
    expect(dmPath(undefined)).toBeUndefined();
  });
});

describe('buildClientErrorDmEntry', () => {
  it('первая строка стека с местом, первый компонент, раздел-литерал', () => {
    const e = buildClientErrorDmEntry(
      {
        message: 'boom',
        section: 'therapist.modeMap',
        source: 'webapp',
        stack: 'Error: boom\n    at Foo (/assets/a.js:1:2)\n    at Bar',
        componentStack: '\n    in Card\n    in App',
      },
      AT,
    );
    expect(e).toEqual({
      rawSection: 'therapist\u2024modeMap',
      message: 'boom',
      frame: 'at Foo (/assets/a․js:1:2)',
      component: 'in Card',
      path: undefined,
      source: 'webapp',
      at: AT,
    });
  });

  it('раздел со свободным текстом в личку не идёт', () => {
    const e = buildClientErrorDmEntry(
      { message: 'x', section: 'Пишите на evil.com', source: 'webapp' },
      AT,
    );
    expect(e.rawSection).toBeUndefined();
    const dotted = buildClientErrorDmEntry(
      { message: 'x', section: 'evil.com', source: 'webapp' },
      AT,
    );
    expect(dotted.rawSection).toBe('evil\u2024com');
  });
});
