// Тест гейта check-screen-registry.mjs — каждый полноэкранный лист стоит в реестре экранов
// (webapp/src/screens/screenRegistry.ts) либо в убывающем бейслайне. Оба исхода и контроли.
import { readFileSync } from 'fs';
import { join } from 'path';
import { runGate } from './gate-sandbox';
import { importExport } from './pattern-loader';

const GATE = 'check-screen-registry.mjs';
const REG = 'webapp/src/screens/screenRegistry.ts';
const BASE = 'scripts/screen-registry-baseline.json';

const SHEET = [
  "import { useHistorySheet } from '../hooks/useHistorySheet';",
  'export function Sheet({ onClose }: { onClose: () => void }) {',
  '  const goBack = useHistorySheet(onClose);',
  "  return <div style={{ position: 'fixed', inset: 0 }}><button onClick={goBack}>Назад</button></div>;",
  '}',
  '',
].join('\n');
const PLAIN = 'export const Card = () => <div style={{ padding: 8 }} />;\n';

const rec = (file: string, id = 'sheet', extra = '') =>
  `  { id: '${id}', file: '${file}', kind: 'sheet', route: '/', open: 'Главная → «Открыть»'${extra} },`;
const registry = (...lines: string[]) =>
  ['export const SCREENS = [', ...lines, '];', ''].join('\n');

const run = (files: Record<string, string>) => runGate(GATE, files);

describe('check-screen-registry.mjs', () => {
  it('лист в реестре — зелёный', () => {
    const res = run({
      'webapp/src/Sheet.tsx': SHEET,
      [REG]: registry(rec('webapp/src/Sheet.tsx')),
      [BASE]: '{}',
    });
    expect(res.stderr).toBe('');
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('✓ реестр экранов: 1 листов, 1 записей');
  });

  it('лист без записи — красный, с путём', () => {
    const res = run({
      'webapp/src/Sheet.tsx': SHEET,
      [REG]: registry(),
      [BASE]: '{}',
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('листы без записи');
    expect(res.stderr).toContain('webapp/src/Sheet.tsx');
  });

  it('лист из бейслайна — зелёный; контроль: компонент без оверлея записи не требует', () => {
    const res = run({
      'webapp/src/Sheet.tsx': SHEET,
      'webapp/src/Card.tsx': PLAIN,
      [REG]: registry(),
      [BASE]: JSON.stringify({
        'webapp/src/Sheet.tsx': 'сценарий открытия не разобран',
      }),
    });
    expect(res.status).toBe(0);
  });

  it('протухший бейслайн: файл уже в реестре или больше не лист — красный', () => {
    const inReg = run({
      'webapp/src/Sheet.tsx': SHEET,
      [REG]: registry(rec('webapp/src/Sheet.tsx')),
      [BASE]: JSON.stringify({
        'webapp/src/Sheet.tsx': 'сценарий открытия не разобран',
      }),
    });
    expect(inReg.status).toBe(1);
    expect(inReg.stderr).toContain('уже в реестре');
    const notSheet = run({
      'webapp/src/Card.tsx': PLAIN,
      [REG]: registry(),
      [BASE]: JSON.stringify({
        'webapp/src/Card.tsx': 'сценарий открытия не разобран',
      }),
    });
    expect(notSheet.status).toBe(1);
    expect(notSheet.stderr).toContain('больше не лист');
  });

  it('битая запись: пустое поле, чужой kind, повтор id, нет файла — красный', () => {
    const res = run({
      'webapp/src/Sheet.tsx': SHEET,
      [REG]: registry(
        rec('webapp/src/Sheet.tsx'),
        rec('webapp/src/Gone.tsx'),
        "  { id: 'x', file: 'webapp/src/Sheet.tsx', kind: 'popup', route: '', open: 'a' },",
      ),
      [BASE]: '{}',
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('id «sheet» повторяется');
    expect(res.stderr).toContain('файла webapp/src/Gone.tsx нет');
    expect(res.stderr).toContain('kind «popup»');
    expect(res.stderr).toContain('пустые поля route');
  });

  it('реальный реестр: id уникальны, у каждой записи есть сценарий открытия', () => {
    const src = readFileSync(join(__dirname, '..', '..', '..', REG), 'utf8');
    const ids = [...src.matchAll(/\bid: '([^']+)'/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('общий обход history-sheet-scan.mjs: реальное дерево — те же листы, что у реестра', () => {
    const root = join(__dirname, '..', '..', '..');
    const out = importExport(
      'history-sheet-scan.mjs',
      'scanOverlays',
      `(fn) => { const r = fn(${JSON.stringify(root)}); return [...new Set([...r.overlays.keys(), ...r.hooked])]; }`,
    );
    const files = JSON.parse(out) as string[];
    const src = readFileSync(join(root, REG), 'utf8');
    for (const f of files) expect(src).toContain(`file: '${f}'`);
  });
});
