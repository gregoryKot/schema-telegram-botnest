// Гейт расписаний: GitHub в этом репозитории даёт 1–3 schedule-тика в сутки,
// сильнее всего режет :00 и шаг */15. Крон — запасной источник, а смок прода,
// единственный наблюдатель после деплоя, будит событие CI на main.
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { triggerBlocks } from './workflow-yaml';

const DIR = join(process.cwd(), '.github', 'workflows');
const files = readdirSync(DIR).filter((f) => f.endsWith('.yml'));
const read = (f: string) => readFileSync(join(DIR, f), 'utf8');

/** Кроны, чья минута попадает на :00 или шаг (`*`, `*\/N`) — их режут первыми. */
export function crowdedCrons(text: string): string[] {
  const block = triggerBlocks(text).schedule ?? '';
  const crons = [...block.matchAll(/cron:\s*['"]([^'"]+)['"]/g)].map(
    (m) => m[1],
  );
  return crons.filter((c) => {
    const minute = c.trim().split(/\s+/)[0];
    return (
      /^\*/.test(minute) || minute.split(',').some((v) => Number(v) % 15 === 0)
    );
  });
}

const wf = (cron: string) =>
  `name: X\n\non:\n  schedule:\n    - cron: '${cron}'\n\njobs:\n  a:\n    runs-on: ubuntu-26.04\n`;

describe('крон на людной минуте — красный', () => {
  it.each(['*/15 * * * *', '0 3 * * *', '30 * * * *', '* * * * *'])(
    '%s',
    (c) => {
      expect(crowdedCrons(wf(c))).toEqual([c]);
    },
  );
  it('контроль: нечётные минуты проходят', () => {
    expect(crowdedCrons(wf('7,37 * * * *'))).toEqual([]);
    expect(crowdedCrons(wf('43 2 * * *'))).toEqual([]);
  });
});

describe('воркфлоу репозитория', () => {
  it.each(files)('%s: кроны не на людной минуте', (f) => {
    expect(crowdedCrons(read(f))).toEqual([]);
  });

  it('смок прода будит CI на main, а не только расписание', () => {
    const run = triggerBlocks(read('prod-smoke.yml')).workflow_run ?? '';
    expect(run).toMatch(/workflows:\s*\[CI\]/);
    expect(run).toMatch(/branches:\s*\[main\]/);
  });
});
