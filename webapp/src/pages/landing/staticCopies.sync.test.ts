// Сверка статических копий визитки с источниками (правило №4 CLAUDE.md).
//
// webapp/public/llms.txt никто не импортирует: его читают LLM, а не код. До
// 2026-11 цена стояла 3 000 ₽ в трёх копиях при 4 000 ₽ при записи. JSON-LD
// визитки собирается из источников в коде (src/practice-jsonld.ts, его спек).
//
// В файлах — дефолт кода: SESSION_DEFAULT_PRICE (src/booking/booking.config.ts),
// его же засеяла последняя миграция в BookingSetting. Фронт этот модуль
// импортировать не может, поэтому число читается из исходника — как в
// cancelPolicy.sync.test.ts. Цену из админки сервер ставит на место дефолта
// при отдаче (src/booking/landing-price.ts), поэтому в файле — именно дефолт.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { formatPrice } from '../../../../shared/src/booking/priceRegion';

const ROOT = resolve(__dirname, '../../../..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');
/** Пробел и неразрывный пробел (toLocaleString ru-RU) — одно и то же. */
const norm = (s: string) => s.replace(/\s+/g, ' ').trim();

function sessionPriceDefault(): number {
  const src = read('src/booking/booking.config.ts');
  const m = /\[SessionType\.SESSION_50\]:\s*(\d+)/.exec(src);
  if (!m) throw new Error('SESSION_DEFAULT_PRICE.SESSION_50 не найден');
  return Number(m[1]);
}

/** Цена, которую засеяла в BookingSetting последняя миграция с ключом. */
function sessionPriceSeeded(): number | null {
  const dir = join(ROOT, 'prisma/migrations');
  let last: number | null = null;
  for (const name of readdirSync(dir).sort()) {
    let sql: string;
    try {
      sql = readFileSync(join(dir, name, 'migration.sql'), 'utf8');
    } catch {
      continue;
    }
    const m = /'price:SESSION_50',\s*'(\d+)'/.exec(sql);
    if (m) last = Number(m[1]);
  }
  return last;
}

const RUB = () => formatPrice(sessionPriceDefault(), 'RUB');

describe('статические копии визитки ↔ источники', () => {
  it('дефолт цены в коде = цена, засеянная миграцией в BookingSetting', () => {
    expect(sessionPriceSeeded()).toBe(sessionPriceDefault());
  });

  it('llms.txt: цена сессии — из источника', () => {
    expect(norm(read('webapp/public/llms.txt'))).toContain(
      `(50 минут, ${norm(RUB())} / 200 ₪ / 65 € / 70 $)`,
    );
  });
});
