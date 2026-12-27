// Тест гейта check-radius-scale.mjs: оба исхода — регресс краснеет, шкала и
// исключения зеленеют.
import { runGate } from './gate-sandbox';
import { loadStringList } from './pattern-loader';

const GATE = 'check-radius-scale.mjs';

describe('check-radius-scale.mjs', () => {
  it('карточка 32px в .css — exit 1 с файлом и строкой', () => {
    const res = runGate(GATE, {
      'webapp/src/styles/card.css':
        '.x-card {\n  padding: 8px;\n  border-radius: 32px;\n}\n',
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('webapp/src/styles/card.css:3');
    expect(res.stderr).toContain('.x-card');
  });

  it('капсула 999px даже у чипа — exit 1: литерал вместо var(--r-pill)', () => {
    const res = runGate(GATE, {
      'webapp/src/a.css': '.x-chip { border-radius: 999px; }\n',
    });
    expect(res.status).toBe(1);
  });

  it('var(--r-pill) у карточки — exit 1; у кнопки, чипа и класса из PILL_ALLOW — нет', () => {
    const bad = runGate(GATE, {
      'webapp/src/a.css': '.x-card { border-radius: var(--r-pill); }\n',
    });
    expect(bad.status).toBe(1);
    expect(bad.stderr).toContain('только у кнопок и чипов');
    const ok = runGate(GATE, {
      'webapp/src/a.css':
        '.ds-btn, .x-btn--sm, .x-chip, .pp-tag, .search-pill { border-radius: var(--r-pill); }\n.cd-tracker, .lt-tab, .mobile-nav-item { border-radius: var(--r-pill); }\n',
    });
    expect(ok.status).toBe(0);
  });

  it('карточка в одном правиле с кнопкой капсулу не получает — exit 1', () => {
    expect(
      runGate(GATE, {
        'webapp/src/a.css':
          '.x-btn, .x-card { border-radius: var(--r-pill); }\n',
      }).status,
    ).toBe(1);
  });

  it('блоки до 28: var(--r-28), 24px и radius={28} — exit 0', () => {
    const res = runGate(GATE, {
      'webapp/src/a.css':
        '.x-card { border-radius: var(--r-28); }\n.y-card { border-radius: 24px; }\n',
      'webapp/src/A.tsx': 'const k = <Skeleton radius={28} />;\n',
    });
    expect(res.status).toBe(0);
  });

  it('инлайн borderRadius: 32 и скелетон radius={30} — exit 1', () => {
    const res = runGate(GATE, {
      'webapp/src/A.tsx':
        'const s = { borderRadius: 32 };\nconst k = <Skeleton radius={30} />;\n',
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('webapp/src/A.tsx:1');
    expect(res.stderr).toContain('webapp/src/A.tsx:2');
  });

  it('шкала, круг 50% и закомментированный литерал — exit 0', () => {
    const res = runGate(GATE, {
      'webapp/src/a.css':
        '/* было: border-radius: 24px */\n.x { border-radius: var(--r-16); }\n.d { border-radius: 50%; }\n.e { border-radius: 14px 14px 0 0; }\n',
      'shared/src/B.tsx':
        "const s = { borderRadius: 'var(--r-12)', width: 4 };\nconst k = <Skeleton radius={16} />;\n",
    });
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('радиусы по шкале');
  });

  it('визитка и админка больше не исключены: литерал 100 в админке — exit 1', () => {
    const res = runGate(GATE, {
      'webapp/src/pages/admin/List.tsx': 'const s = { borderRadius: 100 };\n',
    });
    expect(res.status).toBe(1);
  });

  it('селектор без кнопки и чипа в имени (.ds-seg) капсулу не получает — exit 1', () => {
    expect(
      runGate(GATE, {
        'webapp/src/a.css': '.ds-seg { border-radius: var(--r-pill); }\n',
      }).status,
    ).toBe(1);
  });

  it('PILL_ALLOW и INLINE_PILL_ALLOW пускают капсулу только у своих', () => {
    expect(
      loadStringList('check-radius-scale-rules.mjs', 'PILL_ALLOW'),
    ).toContain('.cd-tracker');
    expect(
      runGate(GATE, {
        'webapp/src/a.css': '.cd-tracker { border-radius: var(--r-pill); }\n',
      }).status,
    ).toBe(0);
    expect(
      runGate(GATE, {
        'webapp/src/a.css': '.cd-week { border-radius: var(--r-pill); }\n',
      }).status,
    ).toBe(1);
    const files = loadStringList(
      'check-radius-scale-rules.mjs',
      'INLINE_PILL_ALLOW',
    );
    expect(files).toContain('webapp/src/components/modeMap/ShapePicker.tsx');
    const line = "const s = { borderRadius: 'var(--r-pill)' };\n";
    expect(
      runGate(GATE, { 'webapp/src/components/modeMap/ShapePicker.tsx': line })
        .status,
    ).toBe(0);
    expect(
      runGate(GATE, { 'webapp/src/components/Other.tsx': line }).status,
    ).toBe(1);
  });
});
