// Нить из звеньев: раскрыто одно, заполненное свёрнутое читается одним взглядом.
import { useState } from 'react';
import { getModeById, getSchemaById } from '../../../../../shared/src/schemaTherapy/schemaTherapyData';
import { FcPick } from './FcPick';
import { FcTexts } from './FcTexts';
import { blockFilled, initialOpen } from './fcModel';
import type { Doc, FcStep } from './fcTypes';

interface Props {
  steps: FcStep[];
  doc: Doc;
  onChange: (next: Doc) => void;
  onGo: (id: string) => void;
}

type Part = FcStep['parts'][number];
type TextsPart = Extract<Part, { kind: 'texts' }>;

/** Что уже отвечено в звене — плашками. */
function values(part: Part, doc: Doc): string[] {
  if (part.kind === 'texts') return part.fields.map((f) => f.value(doc).trim()).filter(Boolean);
  return part.value(doc).flatMap((id) => (part.catalog === 'mode'
    ? getModeById(id)?.name : getSchemaById(id)?.name.split(' / ')[0]) ?? []);
}

function Texts({ part, doc, onChange }: { part: TextsPart; doc: Doc; onChange: (next: Doc) => void }) {
  const [openId, setOpenId] = useState(() => initialOpen(part.fields, part.folded, doc));
  return <FcTexts fields={part.fields} folded={part.folded} openId={openId} onOpen={setOpenId} doc={doc} onChange={onChange} />;
}

export function FcSteps({ steps, doc, onChange, onGo }: Props) {
  // При входе открыто первое пустое; всё отвечено — нить целиком свёрнута.
  const [openId, setOpenId] = useState(() => steps.find((s) => !s.parts.some((p) => blockFilled(p, doc)))?.id ?? null);
  return (
    <ol className="fc-steps">
      {steps.map((step) => {
        const { note } = step;
        const open = step.id === openId;
        const filled = step.parts.some((p) => blockFilled(p, doc));
        const shown = open ? [] : step.parts.flatMap((p) => values(p, doc));
        return (
          <li key={step.id} className={`fc-step${filled ? ' is-filled' : ''}${open ? ' is-open' : ''}${step.lead ? ' is-lead' : ''}`}>
            <button type="button" className="fc-step-head" aria-expanded={open} onClick={() => setOpenId(open ? null : step.id)}>
              <span className="fc-step-label">{step.label}</span>
              {!open && (
                <span className="fc-step-values">
                  {shown.length === 0 ? <span className="ds-link fc-step-plus" aria-hidden="true">Записать</span>
                    : shown.map((v, i) => <span key={i} className="fc-step-value"><span className="fc-step-clamp">{v}</span></span>)}
                </span>
              )}
            </button>
            {open && (
              <div className="fc-step-body">
                {note && (
                  <p className="ds-sub fc-step-note">{note.text}
                    <button type="button" className="ds-link fc-take" onClick={() => onGo(note.to)}>{note.link} →</button>
                  </p>
                )}
                {step.parts.map((part, i) => (part.kind === 'pick'
                  ? <FcPick key={i} block={part} doc={doc} onChange={onChange} />
                  : <Texts key={i} part={part} doc={doc} onChange={onChange} />))}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
