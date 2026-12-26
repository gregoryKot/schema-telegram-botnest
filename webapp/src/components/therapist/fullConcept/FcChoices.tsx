// Ответы тапом: шкала, чипы, пары противоположностей.
import type { Doc, FcBlock } from './fcTypes';

type Of<K extends FcBlock['kind']> = Extract<FcBlock, { kind: K }>;
interface Props<K extends FcBlock['kind']> {
  block: Of<K>;
  doc: Doc;
  onChange: (next: Doc) => void;
}

export function FcScale({ block, doc, onChange, onAdvance }: Props<'scale'> & { onAdvance: () => void }) {
  const value = block.value(doc);
  const { unknown } = block;
  const pick = (id: number) => {
    onChange(block.set(doc, id));
    if (block.advance) onAdvance();
  };
  return (
    <div className="fc-block">
      <p className="ds-label">{block.label}</p>
      <div className="fc-scale" role="group" aria-label={block.label}>
        {block.options.map((o) => (
          <button key={o.id} type="button" className={`fc-cell${value === o.id ? ' is-on' : ''}`} aria-pressed={value === o.id}
            onClick={() => pick(o.id)}>{o.label}</button>
        ))}
      </div>
      {(block.ends || block.unknown) && (
        <div className="fc-ends">
          <span className="ds-sub">{block.ends?.[0]}</span>
          {unknown && (
            <button type="button" className={`ds-link fc-unknown${value === unknown.id ? ' is-on' : ''}`}
              aria-pressed={value === unknown.id} onClick={() => pick(unknown.id)}>{unknown.label}</button>
          )}
          <span className="ds-sub">{block.ends?.[1]}</span>
        </div>
      )}
      {block.facts?.map((fact) => <p key={fact} className="ds-sub">{fact}</p>)}
    </div>
  );
}

function Chip({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" className={`ds-chip ds-chip--toggle fc-chip${on ? ' is-on' : ''}`} aria-pressed={on} onClick={onClick}>
      {on && <span aria-hidden="true">✓</span>}{label}
    </button>
  );
}

export function FcChips({ block, doc, onChange }: Props<'chips'>) {
  const value = block.value(doc);
  const toggle = (id: string) => onChange(block.set(doc, value.includes(id) ? value.filter((v) => v !== id) : [...value, id]));
  return (
    <div className="fc-block">
      <p className="ds-label">{block.label}</p>
      <div className="fc-chips" role="group" aria-label={block.label}>
        {block.options.map((o) => <Chip key={o.id} label={o.label} on={value.includes(o.id)} onClick={() => toggle(o.id)} />)}
      </div>
    </div>
  );
}

export function FcPairs({ block, doc, onChange }: Props<'pairs'>) {
  const value = block.value(doc);
  const toggle = (id: string, other: string) =>
    onChange(block.set(doc, value.includes(id) ? value.filter((v) => v !== id) : [...value.filter((v) => v !== other), id]));
  return (
    <div className="fc-block">
      <p className="ds-label">{block.label}</p>
      {block.pairs.map(([a, b]) => (
        <div key={a.id} className="fc-pair" role="group" aria-label={`${a.label} или ${b.label}`}>
          <Chip label={a.label} on={value.includes(a.id)} onClick={() => toggle(a.id, b.id)} />
          <Chip label={b.label} on={value.includes(b.id)} onClick={() => toggle(b.id, a.id)} />
        </div>
      ))}
    </div>
  );
}
