// Выбор схем или режимов: кандидаты чипами, остальные — за «Все …».
import { useState } from 'react';
import { ConceptModePicker } from '../../../../../shared/src/therapy/conceptGraph/ConceptModePicker';
import { ConceptSchemaPicker } from '../../../../../shared/src/therapy/conceptGraph/ConceptSchemaPicker';
import { getModeById, getSchemaById } from '../../../../../shared/src/schemaTherapy/schemaTherapyData';
import type { Doc, FcBlock } from './fcTypes';

type Block = Extract<FcBlock, { kind: 'pick' }>;
const COPY = {
  schema: { all: 'Все схемы', name: (id: string) => getSchemaById(id)?.name },
  mode: { all: 'Все режимы', name: (id: string) => getModeById(id)?.name },
};

export function FcPick({ block, doc, onChange }: { block: Block; doc: Doc; onChange: (next: Doc) => void }) {
  const [all, setAll] = useState(false);
  const copy = COPY[block.catalog];
  const value = block.value(doc);
  const shown = [...new Set([...value, ...block.quick])].filter((id) => copy.name(id));
  function toggle(id: string) {
    if (value.includes(id)) onChange(block.set(doc, value.filter((v) => v !== id)));
    else if (value.length < block.max) onChange(block.set(doc, [...value, id]));
  }
  return (
    <div className="fc-block">
      <p className="ds-label">{block.label}</p>
      <div className="fc-chips" role="group" aria-label={block.label}>
        {shown.map((id) => {
          const on = value.includes(id);
          return (
            <button key={id} type="button" className={`ds-chip ds-chip--toggle fc-chip${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => toggle(id)}>
              {on && <span aria-hidden="true">✓</span>}{copy.name(id)?.split(' / ')[0]}
              {block.marked?.has(id) && <span className="fc-dot" role="img" aria-label="высоко по тесту YSQ" />}
            </button>
          );
        })}
        <button type="button" className="ds-link fc-take" aria-expanded={all} onClick={() => setAll((v) => !v)}>{all ? 'Свернуть' : copy.all}</button>
      </div>
      {shown.some((id) => block.marked?.has(id)) && <p className="ds-sub"><span className="fc-dot" aria-hidden="true" /> высоко по тесту YSQ</p>}
      {all && (block.catalog === 'schema'
        ? <ConceptSchemaPicker activeIds={value} onToggle={toggle} />
        : <ConceptModePicker activeModeIds={value} onToggle={toggle} groupIds={block.groupIds} />)}
    </div>
  );
}
