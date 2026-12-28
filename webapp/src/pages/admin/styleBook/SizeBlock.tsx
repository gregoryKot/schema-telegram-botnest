import { book, light, sentences } from './model';

export function SizeBlock() {
  return (
    <>
      <h2 className="stb-h">Радиусы</h2>
      <ul className="stb-list">
        {book.radii.map((r) => (
          <li key={r.token} className="stb-row">
            <span className="stb-box" style={{ borderRadius: `var(${r.token})` }} aria-hidden="true" />
            <div className="stb-row-text">
              <p className="stb-meta"><code>{r.token}</code> · {light(r.token)}</p>
              <p className="stb-use">{r.use}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="stb-note">{book.radiiNote}</p>
      <h2 className="stb-h">Отступы</h2>
      <ul className="stb-plain">
        {book.spacing.tokens.map((token) => (
          <li key={token} className="stb-space">
            <code>{token}</code>
            <span className="stb-bar" style={{ width: `var(${token})` }} aria-hidden="true" />
          </li>
        ))}
      </ul>
      <p className="stb-note">{book.spacing.note}</p>
      <h2 className="stb-h">Тени</h2>
      <ul className="stb-list">
        {book.shadows.map((s) => (
          <li key={s.token} className="stb-row">
            <span className="stb-box stb-box--shadow" style={{ boxShadow: `var(${s.token})` }} aria-hidden="true" />
            <div className="stb-row-text">
              <p className="stb-meta"><code>{s.token}</code></p>
              <p className="stb-use">{s.use}</p>
            </div>
          </li>
        ))}
      </ul>
      <ul className="stb-plain">
        {sentences(book.rings).map((line) => <li key={line}>{line}</li>)}
      </ul>
      <h2 className="stb-h">Ширины</h2>
      <ul className="stb-list">
        {book.widths.map((w) => (
          <li key={w.token} className="stb-item">
            <p className="stb-meta"><code>{w.token}</code> · {light(w.token)}</p>
            <p className="stb-use">{w.use}</p>
          </li>
        ))}
      </ul>
      <p className="stb-note">{book.widthsNote}</p>
      <h2 className="stb-h">Переломы раскладки</h2>
      <ul className="stb-plain">
        {book.breakpoints.map((b) => <li key={b.edge}>{b.edge} — {b.name}</li>)}
      </ul>
    </>
  );
}
