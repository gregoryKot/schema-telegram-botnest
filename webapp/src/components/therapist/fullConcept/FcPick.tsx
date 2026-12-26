// Выбор схем или режимов: кандидаты чипами, остальные — за «Все …».
import { useState } from 'react';
import { ConceptModePicker } from '../../../../../shared/src/therapy/conceptGraph/ConceptModePicker';
import { ConceptSchemaPicker } from '../../../../../shared/src/therapy/conceptGraph/ConceptSchemaPicker';
import { getModeById, getSchemaById, MODE_GROUPS } from '../../../../../shared/src/schemaTherapy/schemaTherapyData';
import { HistoryConfirmDialog } from '../../HistoryConfirmDialog';
import type { Doc, FcBlock } from './fcTypes';

type Block = Extract<FcBlock, { kind: 'pick' }>;
const COPY = {
  schema: { all: 'Все схемы', name: (id: string) => getSchemaById(id)?.name.split(' / ')[0] },
  mode: { all: 'Все режимы', name: (id: string) => getModeById(id)?.name },
};

/** Все режимы разрешённых групп уже на виду — «Все …» открывать нечего. */
function allShown(block: Block, shown: string[]) {
  const groups = block.catalog === 'mode' ? block.groupIds : undefined;
  return !!groups && MODE_GROUPS.filter((g) => groups.includes(g.id)).every((g) => g.items.every((m) => shown.includes(m.id)));
}

export function FcPick({ block, doc, onChange }: { block: Block; doc: Doc; onChange: (next: Doc) => void }) {
  // Частых нет (данных о клиенте мало) — весь список открыт сразу.
  const [all, setAll] = useState(() => block.quick.length === 0);
  const [removing, setRemoving] = useState<string | null>(null);
  const copy = COPY[block.catalog];
  const value = block.value(doc);
  const shown = [...new Set([...value, ...block.quick])].filter((id) => copy.name(id));
  const drop = (id: string) => onChange(block.set(doc, value.filter((v) => v !== id)));
  function toggle(id: string) {
    if (value.includes(id)) {
      if (block.written?.(doc, id)) setRemoving(id);
      else drop(id);
    } else if (block.max === 1) onChange(block.set(doc, [id]));
    else if (value.length < block.max) onChange(block.set(doc, [...value, id]));
  }
  return (
    <div className="fc-block">
      <p className="ds-label">{block.label}</p>
      <div className="fc-chips" role="group" aria-label={block.label}>
        {!all && shown.map((id) => {
          const on = value.includes(id);
          return (
            <button key={id} type="button" className={`ds-chip ds-chip--toggle fc-chip${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => toggle(id)}>
              {on && <span aria-hidden="true">✓</span>}{copy.name(id)}
              {block.marked?.has(id) && <span className="fc-dot" role="img" aria-label="высоко по тесту YSQ" />}
            </button>
          );
        })}
        {(all || !allShown(block, shown)) && (
          <button type="button" className={all || shown.length ? 'ds-link fc-take' : 'fc-add'} aria-expanded={all} onClick={() => setAll((v) => !v)}>{all ? 'Свернуть' : copy.all}</button>
        )}
      </div>
      {!all && shown.some((id) => block.marked?.has(id)) && <p className="ds-sub"><span className="fc-dot" aria-hidden="true" /> высоко по тесту YSQ</p>}
      {block.max > 1 && value.length >= block.max && <p className="ds-sub" role="status">Выбрано {value.length} из {block.max}, это предел.</p>}
      {all && (block.catalog === 'schema'
        ? <ConceptSchemaPicker activeIds={value} onToggle={toggle} />
        : <ConceptModePicker activeModeIds={value} onToggle={toggle} groupIds={block.groupIds} />)}
      {removing && (
        <HistoryConfirmDialog
          title={`Убрать «${copy.name(removing) ?? removing}»?`}
          message="Записанное про этот выбор удалится из разбора."
          confirmLabel="Убрать" cancelLabel="Оставить"
          onConfirm={() => drop(removing)} onCancel={() => setRemoving(null)}
        />
      )}
    </div>
  );
}
