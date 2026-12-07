// Тест гейта check-sheet-focus-trap.mjs: лист с useHistorySheet обязан держать фокус
// (FocusTrap/useDialogA11y/оболочка) либо стоять в бейслайне с причиной. Оба исхода
// плюс контрольный образец: ловушка, упомянутая в комментарии, ловушкой не считается.
import { runGate } from './gate-sandbox';

const GATE = 'check-sheet-focus-trap.mjs';
const BASELINE = 'scripts/sheet-focus-trap-baseline.json';

const sheet = (body: string, extra = '') =>
  [
    "import { useHistorySheet } from '../hooks/useHistorySheet';",
    extra,
    'export function Sheet({ onClose }: { onClose: () => void }) {',
    '  const goBack = useHistorySheet(onClose);',
    `  return ${body};`,
    '}',
    '',
  ].join('\n');

const BARE = sheet(
  '<div className="ex2-screen"><button onClick={goBack}>Назад</button></div>',
);
const TRAPPED = sheet(
  '<FocusTrap label="Лист"><div className="ex2-screen"><button onClick={goBack}>Назад</button></div></FocusTrap>',
  "import { FocusTrap } from './FocusTrap';",
);
const REASON = 'ловушка стоит у потребителя-хоста листа';

describe('check-sheet-focus-trap.mjs', () => {
  it('лист в FocusTrap — exit 0', () => {
    const res = runGate(GATE, {
      'webapp/src/Sheet.tsx': TRAPPED,
      [BASELINE]: '{}',
    });
    expect(res.status).toBe(0);
    expect(res.stdout).toContain(
      '✓ гейт ловушки фокуса: 1 листов, 1 с ловушкой',
    );
  });

  it('лист без ловушки и без записи — красный с путём', () => {
    const res = runGate(GATE, {
      'webapp/src/Sheet.tsx': BARE,
      [BASELINE]: '{}',
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain(
      'webapp/src/Sheet.tsx: лист с useHistorySheet без ловушки фокуса',
    );
  });

  it('ловушка только в комментарии — по-прежнему красный', () => {
    const src = sheet(
      '<div className="ex2-screen" />',
      '// TODO: <FocusTrap> и useDialogA11y() позже',
    );
    const res = runGate(GATE, {
      'webapp/src/Sheet.tsx': src,
      [BASELINE]: '{}',
    });
    expect(res.status).toBe(1);
  });

  it('лист без ловушки с записью-причиной — зелёный', () => {
    const res = runGate(GATE, {
      'webapp/src/Sheet.tsx': BARE,
      [BASELINE]: JSON.stringify({ 'webapp/src/Sheet.tsx': REASON }),
    });
    expect(res.status).toBe(0);
  });

  it('протухшая запись (ловушка уже есть, файла нет) и короткая причина — красный', () => {
    const res = runGate(GATE, {
      'webapp/src/Sheet.tsx': TRAPPED,
      'webapp/src/Other.tsx': BARE,
      [BASELINE]: JSON.stringify({
        'webapp/src/Sheet.tsx': REASON,
        'webapp/src/Gone.tsx': REASON,
        'webapp/src/Other.tsx': 'коротко',
      }),
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('протухшая запись: webapp/src/Sheet.tsx');
    expect(res.stderr).toContain('протухшая запись: webapp/src/Gone.tsx');
    expect(res.stderr).toContain(
      'webapp/src/Other.tsx: причина короче 20 символов',
    );
  });

  it('нет бейслайна — красный', () => {
    const res = runGate(GATE, { 'webapp/src/Sheet.tsx': TRAPPED });
    expect(res.status).toBe(1);
  });
});
