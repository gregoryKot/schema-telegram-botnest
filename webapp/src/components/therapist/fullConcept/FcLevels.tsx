// Стороны одним списком: строка — сторона и три отметки, пример — под отмеченной.
import { useState } from 'react';
import { Chip } from './FcChoices';
import { FcTexts } from './FcTexts';
import { initialOpen } from './fcModel';
import type { Doc, FcBlock } from './fcTypes';

type Block = Extract<FcBlock, { kind: 'levels' }>;
const EXAMPLE = '+ пример';

interface RowProps {
  row: Block['rows'][number];
  options: Block['options'];
  doc: Doc;
  onChange: (next: Doc) => void;
}

function Row({ row, options, doc, onChange }: RowProps) {
  const value = row.level.value(doc);
  const [openId, setOpenId] = useState(() => initialOpen([row.note], EXAMPLE, doc));
  return (
    <>
      <div className="fc-line fc-line--scale" role="group" aria-label={row.name}>
        <span>{row.name}</span>
        {options.map((o) => (
          // Повторный тап по выбранному снимает отметку.
          <Chip key={o.id} label={o.label} on={value === o.id}
            onClick={() => onChange(row.level.set(doc, value === o.id ? undefined : o.id))} />
        ))}
      </div>
      {!!(value || row.note.value(doc)) && (
        <FcTexts fields={[row.note]} folded={EXAMPLE} openId={openId} onOpen={setOpenId} doc={doc} onChange={onChange} />
      )}
    </>
  );
}

export function FcLevels({ block, doc, onChange }: { block: Block; doc: Doc; onChange: (next: Doc) => void }) {
  return (
    <div className="fc-block fc-levels">
      {block.rows.map((row) => <Row key={row.note.id} row={row} options={block.options} doc={doc} onChange={onChange} />)}
    </div>
  );
}
