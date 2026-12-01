// Тест гейта check-screen-share-names.mjs: имя клиента в .tsx — только через примитив «Показа экрана»
// (appShell/screenShareMode или ScreenShareHidden) или с классификацией в бейслайне.
import { runGate } from './gate-sandbox';

const BASE = 'scripts/screen-share-names-baseline.json';
const NAME_ROW =
  'export const Row = ({ c }) => <span>{clientDisplayName(c)}</span>;\n';

describe('check-screen-share-names.mjs', () => {
  it('имя клиента без примитива и без записи — exit 1 с файлом', () => {
    const res = runGate('check-screen-share-names.mjs', {
      'webapp/src/guide/Row.tsx': NAME_ROW,
      [BASE]: '{}',
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('webapp/src/guide/Row.tsx');
  });

  it('имя под ScreenShareHidden — exit 0', () => {
    const res = runGate('check-screen-share-names.mjs', {
      'webapp/src/guide/Row.tsx':
        "import { ScreenShareHidden } from '../components/appShell/ScreenShareHidden';\n" +
        NAME_ROW,
      [BASE]: '{}',
    });
    expect(res.status).toBe(0);
  });

  it('классифицированный файл — exit 0; запись без вида — exit 1', () => {
    const ok = runGate('check-screen-share-names.mjs', {
      'webapp/src/guide/Row.tsx': NAME_ROW,
      [BASE]: JSON.stringify({
        'webapp/src/guide/Row.tsx': {
          kind: 'open-client',
          reason: 'шапка карточки открытого клиента',
        },
      }),
    });
    expect(ok.status).toBe(0);
    const bad = runGate('check-screen-share-names.mjs', {
      'webapp/src/guide/Row.tsx': NAME_ROW,
      [BASE]: JSON.stringify({
        'webapp/src/guide/Row.tsx': {
          kind: 'whatever',
          reason: 'шапка карточки открытого клиента',
        },
      }),
    });
    expect(bad.status).toBe(1);
  });

  it('протухшая запись (имени в файле нет) — exit 1; имя только в комментарии и тесте не считается', () => {
    const res = runGate('check-screen-share-names.mjs', {
      'webapp/src/guide/Row.tsx':
        '// clientDisplayName(c) — когда-то было тут\nexport const Row = () => null;\n',
      'webapp/src/guide/Row.test.tsx': NAME_ROW,
      [BASE]: JSON.stringify({
        'webapp/src/guide/Row.tsx': {
          kind: 'route',
          reason: 'экран закрыт гардом маршрута',
        },
      }),
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('больше не рисует');
  });
});
