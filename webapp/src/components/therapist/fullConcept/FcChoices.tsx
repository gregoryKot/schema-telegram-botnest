// Ответы тапом: шкала, чипы, пары противоположностей.
import type { Doc, FcBlock } from './fcTypes';

type Of<K extends FcBlock['kind']> = Extract<FcBlock, { kind: K }>;
interface Props<K extends FcBlock['kind']> {
  block: Of<K>;
  doc: Doc;
  onChange: (next: Doc) => void;
}

export function FcScale({ block, doc, onChange }: Props<'scale'>) {
  const value = block.value(doc);
  const { unknown } = block;
  // Повторный тап по выбранному снимает ответ: случайная оценка не остаётся навсегда.
  const pick = (id: number) => onChange(block.set(doc, value === id ? undefined : id));
  return (
    <div className="fc-block">
      <p className="ds-label">{block.label}</p>
      <div className="fc-scale" role="group" aria-label={block.label}>
        {block.options.map((o) => (
          <button key={o.id} type="button" className={`fc-cell${value === o.id ? ' is-on' : ''}`} aria-pressed={value === o.id}
            onClick={() => pick(o.id)}>{o.label}</button>
        ))}
      </div>
      {block.ends && (
        <div className="fc-ends"><span className="ds-sub">{block.ends[0]}</span><span className="ds-sub">{block.ends[1]}</span></div>
      )}
      {block.marks && (
        <p className="ds-sub fc-mark" role="status">
          {value !== undefined && block.marks.by[value] ? `${value} — ${block.marks.by[value]}` : block.marks.legend}
        </p>
      )}
      {unknown && <div className="fc-unknown"><Chip label={unknown.label} on={value === unknown.id} onClick={() => pick(unknown.id)} /></div>}
      {block.facts?.map((fact) => <p key={fact} className="ds-sub">{fact}</p>)}
    </div>
  );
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
