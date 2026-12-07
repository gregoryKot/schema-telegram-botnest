// @vitest-environment node
// Кегли примитивов кабинета — со шкалы --fs-* (index.css), не литералом: иначе экраны кабинета
// расходятся с карточкой клиента и точечные перекрытия плодятся по файлам.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (f: string) => readFileSync(join(__dirname, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const SCALED = ['.ds-link', '.ds-back', '.ds-eyebrow', '.ds-label', '.ds-h2', '.ds-h3'];

/** Пары «селекторы → тело» всех правил файла, включая правила внутри медиа-блоков. */
function rules(css: string): Array<{ sels: string[]; body: string }> {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    sels: m[1].split(',').map((s) => s.trim()),
    body: m[2],
  }));
}

describe('шкала кеглей примитивов кабинета', () => {
  const css = read('cabinet.css');
  it.each(SCALED)('%s: font-size без литерала px', (sel) => {
    const own = rules(css).filter((r) => r.sels.includes(sel));
    expect(own.length, sel).toBeGreaterThan(0);
    for (const r of own) expect(r.body, sel).not.toMatch(/font(-size)?\s*:[^;]*\d+(\.\d+)?px/);
  });

  it.each(['therapist-card.css', 'client-overview.css'])('%s: ds-link/ds-back не перекрывают кегль точечно', (f) => {
    for (const r of rules(read(f))) {
      if (r.sels.some((s) => /\.ds-(link|back)\b/.test(s))) expect(r.body, r.sels.join(', ')).not.toMatch(/font-size/);
    }
  });

  it('контрольный образец: литерал в правиле ловится', () => {
    const [r] = rules('.ds-link { font-size: 13px; }');
    expect(r.body).toMatch(/font(-size)?\s*:[^;]*\d+(\.\d+)?px/);
  });
});
