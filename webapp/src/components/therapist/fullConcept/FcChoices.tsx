// Ответы тапом: шкала, чипы, пары противоположностей.
import type { Doc, FcBlock } from './fcTypes';

type Of<K extends FcBlock['kind']> = Extract<FcBlock, { kind: K }>;
interface Props<K extends FcBlock['kind']> {
  block: Of<K>;
  doc: Doc;
  onChange: (next: Doc) => void;
}

export function Chip({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" className={`ds-chip ds-chip--toggle fc-chip${on ? ' is-on' : ''}`} aria-pressed={on} onClick={onClick}>
      {on && <span aria-hidden="true">✓</span>}{label}
    </button>
  );
}

/** Один список строк, у каждой — отметка по столбцу («поначалу», «сейчас»). */
export function FcColumns({ block, doc, onChange }: Props<'columns'>) {
  return (
    <div className="fc-block">
      {block.options.map((o) => (
        <div key={o.id} className="fc-line" role="group" aria-label={o.label}>
          <span>{o.label}</span>
          {block.columns.map((column) => {
            const value = column.value(doc);
            const on = value.includes(o.id);
            return <Chip key={column.label} label={column.label} on={on}
              onClick={() => onChange(column.set(doc, on ? value.filter((v) => v !== o.id) : [...value, o.id]))} />;
          })}
        </div>
      ))}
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
