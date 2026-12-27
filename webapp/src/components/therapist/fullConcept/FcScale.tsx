// Шкала тапом: клетки и строка под ними — опорные отметки, после выбора — что значит выбранная.
import { Fragment } from 'react';
import { Chip } from './FcChoices';
import type { Doc, FcBlock } from './fcTypes';

type Block = Extract<FcBlock, { kind: 'scale' }>;

export function FcScale({ block, doc, onChange }: { block: Block; doc: Doc; onChange: (next: Doc) => void }) {
  const value = block.value(doc);
  const { unknown, marks } = block;
  // Повторный тап по выбранному снимает ответ: случайная оценка не остаётся навсегда.
  const pick = (id: number) => onChange(block.set(doc, value === id ? undefined : id));
  const meaning = value === undefined ? undefined : marks.by[value];
  return (
    <div className="fc-block">
      <p className="ds-label">{block.label}</p>
      <div className="fc-scale" role="group" aria-label={block.label}>
        {block.options.map((o) => (
          <button key={o.id} type="button" className={`fc-cell${value === o.id ? ' is-on' : ''}`} aria-pressed={value === o.id}
            onClick={() => pick(o.id)}>{o.label}</button>
        ))}
      </div>
      <p className={`ds-sub fc-mark${meaning ? ' is-picked' : ''}`} role="status">
        {meaning ? `${value} — ${meaning}` : marks.legend.split(' · ').map((part, i) => <Fragment key={part}>{i > 0 && <span className="fc-mark-dot"> · </span>}<span>{part}</span></Fragment>)}
      </p>
      {unknown && <div className="fc-unknown"><Chip label={unknown.label} on={value === unknown.id} onClick={() => pick(unknown.id)} /></div>}
      {block.facts?.map((fact) => <p key={fact} className="ds-sub">{fact}</p>)}
    </div>
  );
}
