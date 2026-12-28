import type { CSSProperties } from 'react';
import { PAPER_HUE } from '../../../../../shared/src/theme/paperHue';
import { sheetVars } from '../../../../../shared/src/theme/paperSheet';
import { book, colorText, inTheme } from './model';

const THEMES = [['light', 'Свет'], ['dark', 'Тьма']] as const;

// Образец лежит на фоне своей темы: полупрозрачный цвет на чужом фоне не виден.
function Swatch({ token, theme, name }: { token: string; theme: 'light' | 'dark'; name: string }) {
  const { value, own } = inTheme(token, theme);
  return (
    <span className="stb-swatch" style={{ background: inTheme('--bg', theme).value, color: inTheme('--text', theme).value }}>
      <span className="stb-chip" style={{ background: value }} aria-hidden="true" />
      <span className="stb-value"><span className="stb-theme">{name}</span> {own ? colorText(value) : 'как в светлой'}</span>
    </span>
  );
}

export function ColorBlock() {
  return (
    <>
      <ul className="stb-list">
        {book.colors.map((c) => (
          <li key={c.tokens[0]} className="stb-item">
            <p className="stb-use">{c.use}</p>
            {c.tokens.map((token) => (
              <div key={token} className="stb-color-row">
                <code>{token}</code>
                {THEMES.map(([id, name]) => <Swatch key={id} token={token} theme={id} name={name} />)}
              </div>
            ))}
          </li>
        ))}
      </ul>
      <h2 className="stb-h">Цвета «Справочника»</h2>
      <p className="stb-note">{book.guideColors.note}</p>
      {THEMES.map(([id, name]) => (
        <div key={id}>
          <p className="stb-meta">{name}</p>
          <div className="stb-hues gr-ref" style={{ '--sheet-day': id === 'light' ? 1 : 0 } as CSSProperties}>
            {Object.entries(PAPER_HUE).map(([hueName, hue]) => (
              <span key={hueName} className="pp-paper stb-hue" style={{ ...sheetVars(hue), color: inTheme('--text', id).value } as CSSProperties}>{hueName}</span>
            ))}
          </div>
        </div>
      ))}
      <h2 className="stb-h">Вычеркнуто</h2>
      <ul className="stb-plain">
        {book.retiredColors.map((r) => <li key={r.from}>{r.from} → {r.to}</li>)}
      </ul>
    </>
  );
}
