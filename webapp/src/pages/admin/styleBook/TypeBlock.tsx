import { book, familyName, light, phone } from './model';

export function TypeBlock() {
  return (
    <>
      <ul className="stb-list">
        {book.textRoles.map((r) => (
          <li key={r.token} className="stb-item">
            <p className="stb-sample" style={{ font: `var(${r.token})` }}>Схема и режим 24</p>
            <p className="stb-meta">
              <code>{r.token}</code> · {light(r.token)}
              {phone(r.token) && <> · телефон {phone(r.token)}</>}
            </p>
            <p className="stb-use">{r.use}{r.exception && ` (${r.exception})`}</p>
          </li>
        ))}
      </ul>
      <h2 className="stb-h">Семейства</h2>
      <ul className="stb-list">
        {book.families.map((f) => (
          <li key={f.token} className="stb-item">
            <p className="stb-meta"><code>{f.token}</code> · {familyName(light(f.token))}</p>
            <p className="stb-use">{f.use}</p>
          </li>
        ))}
      </ul>
      <p className="stb-note">{book.typeNote}</p>
    </>
  );
}
