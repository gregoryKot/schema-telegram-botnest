// Концептуализация целиком: скачать PDF, прочитать, тапом перейти к вопросу.
import { useId, useState } from 'react';
import { CASE_NOTE } from '../fcCaseBase';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { SheetButton } from '../../../../worksheets/SheetButton';
import { GlyphArrowLeft } from '../../../exercises/ExGlyphs';
import type { ClientDetail } from '../../clientSheetTypes';
import { conceptClientName } from '../../concept/conceptClientName';
import { FcCaseParts } from '../FcCaseChapters';
import type { FcCaseNav } from '../FcFrame';
import type { Doc } from '../fcTypes';
import { formCase, therapyFacts } from './formCase';
import '../../../../styles/full-concept-case.css';

export function FormCaseView({ detail, doc, plan, nav }: { detail: ClientDetail; doc: Doc; plan: readonly PlanItem[]; nav: FcCaseNav }) {
  const id = useId();
  const [named, setNamed] = useState(false); // имя в файле — только по выбору терапевта, каждый раз заново
  const model = formCase(doc, plan);
  const name = conceptClientName(detail.selectedClient)?.split(/\s+/)[0] ?? null; // фамилия в файл не попадает
  const facts = therapyFacts(detail);
  const own = [doc.work?.hard?.trim() ? 'трудности терапевта' : '', model.parts.some((p) => p.id === 'f-super') ? 'супервизия' : ''].filter(Boolean);
  const parts = model.parts.map(({ title, items }) => ({ title, items: items.map(({ head, lines }) => ({ head: head ?? '', lines: lines ?? [] })) }));
  return (
    <div className="fc-case">
      <button type="button" className="ds-back fc-case-back" onClick={nav.onToc}><GlyphArrowLeft /> К главам</button>
      <h2 className="fc-case-h">Концептуализация целиком</h2>
      {model.parts.length === 0 ? (
        <>
          <p className="fc-case-empty">Здесь соберётся всё записанное. Его можно будет скачать в PDF.</p>
          <button type="button" className="ds-btn fc-case-start" onClick={nav.onStart}>К первому вопросу</button>
        </>
      ) : (
        <>
          {facts && <p className="ds-sub fc-case-note">В терапии: {facts}</p>}
          <div className="fc-pdf">
            <SheetButton place="concept" sheets={[{ label: 'Концептуализация', request: { id: 'case', answers: { name: named ? name : null, facts, parts } } }]} />
            {name && (
              <label htmlFor={id} className="fc-pdf-name">
                <button id={id} type="button" role="switch" aria-checked={named} aria-label="Имя клиента в файле" className="ds-switch" onClick={() => setNamed((v) => !v)}>
                  <span className="ds-switch-knob" />
                </button>
                <span>Имя клиента в файле</span>
              </label>
            )}
          </div>
          <p className="ds-sub fc-case-note">{own.length ? `В файле есть ${own.join(' и ')}. Он для коллег, не для клиента.` : CASE_NOTE}</p>
          <FcCaseParts model={model} go={nav.onGo} open={nav.openParts} onOpen={nav.onOpenParts} />
        </>
      )}
    </div>
  );
}
