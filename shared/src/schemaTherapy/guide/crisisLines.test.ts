// Номера кризисных линий в справочнике берутся из кризисной карточки: литерал номера в `guide/**` — красный.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CRISIS_HOTLINES } from '../../utils/crisisMarkers';
import { ADULT_LINE, CHILD_LINE } from './crisisLines';

const PHONE = /8[-\s]?800[-\s]?\d|\b8800\d/;

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return sources(p);
    return /\.tsx?$/.test(n) && !/\.test\.tsx?$/.test(n) ? [p] : [];
  });
}

describe('номера кризисных линий в справочнике', () => {
  it('образец: литерал ловится, обычное число нет', () => {
    expect(PHONE.test('позвонить 8-800-100-49-94')).toBe(true);
    expect(PHONE.test('сессия 800 рублей и 8 шагов')).toBe(false);
  });

  it('источник — кризисная карточка', () => {
    expect(ADULT_LINE).toBe(CRISIS_HOTLINES[0].display);
    expect(CHILD_LINE).toBe(CRISIS_HOTLINES[1].display);
  });

  it('в файлах `guide/**` нет литерала номера, кроме источника', () => {
    const own = join(__dirname, 'crisisLines.ts');
    const leaked = sources(__dirname)
      .filter((p) => p !== own)
      .filter((p) => PHONE.test(readFileSync(p, 'utf8')));
    expect(leaked).toEqual([]);
  });
});
