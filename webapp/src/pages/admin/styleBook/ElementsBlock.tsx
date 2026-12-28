import { book, sentences, stateName, type BookElement } from './model';
import { SAMPLES } from './samples';

function Element({ e }: { e: BookElement }) {
  return (
    <li className="stb-item">
      <p className="stb-title">{e.name}</p>
      {SAMPLES[e.id] && <div className="stb-demo">{SAMPLES[e.id]}</div>}
      <p className="stb-use">{e.use}</p>
      <p className="stb-meta">Так: {e.good}. Не так: {e.bad}.</p>
      <p className="stb-meta"><code>{e.as}</code> · {stateName(e.states)}</p>
    </li>
  );
}

// «Завести» — вперёд: это и есть долг, который надо видеть.
const GROUPS = [
  { title: 'Завести', items: book.elements.filter((e) => e.status === 'завести') },
  { title: 'Есть', items: book.elements.filter((e) => e.status !== 'завести') },
];

export function ElementsBlock() {
  return (
    <>
      <ul className="stb-plain">
        {sentences(book.states).map((line) => <li key={line}>{line}</li>)}
      </ul>
      {GROUPS.map((g) => (
        <section key={g.title} className="stb-group" aria-label={g.title}>
          <h2 className="stb-h">{g.title} · {g.items.length}</h2>
          <ul className="stb-list">
            {g.items.map((e) => <Element key={e.id} e={e} />)}
          </ul>
        </section>
      ))}
    </>
  );
}
