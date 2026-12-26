// Главные трудности: строка на каждую, предложения — новой строкой.
import { LimitedTextarea } from '../../../../../shared/src/components/LimitedTextarea';
import { FC_MAX, FC_MID } from '../../../../../shared/src/therapy/fullConcept/model';
import type { FcProblem } from '../../../../../shared/src/therapy/fullConcept/types';
import { detectCrisisAny } from '../../../utils/crisisMarkers';
import { CrisisCard } from '../../CrisisCard';
import { FcSuggestions } from './FcSuggestions';
import { patchChapter } from './fcDoc';
import type { Doc, FcSuggestion } from './fcTypes';

const newId = () => Math.random().toString(36).slice(2, 10);

export function FcProblems({ suggest, doc, onChange }: { suggest: FcSuggestion[]; doc: Doc; onChange: (next: Doc) => void }) {
  const list: FcProblem[] = doc.life?.problems ?? [];
  const write = (problems: FcProblem[]) => onChange(patchChapter(doc, 'life', { problems }));
  const full = list.length >= FC_MAX.problems;
  const open = suggest.filter((s) => !list.some((p) => p.text?.includes(s.text)));
  return (
    <div className="fc-fields">
      {list.map((p, i) => (
        <div key={p.id} className="fc-problem">
          <LimitedTextarea max={FC_MID} className="fc-area" rows={2} value={p.text ?? ''} aria-label={`Трудность ${i + 1}`}
            onChange={(e) => write(list.map((x) => (x.id === p.id ? { ...x, text: e.target.value } : x)))} />
          <button type="button" className="ds-link fc-remove" aria-label={`Убрать трудность ${i + 1}`}
            onClick={() => write(list.filter((x) => x.id !== p.id))}>Убрать</button>
          {detectCrisisAny(p.text ?? '') && <CrisisCard surface="note" compact />}
        </div>
      ))}
      {!full && <button type="button" className="ds-btn ds-btn--secondary fc-add" onClick={() => write([...list, { id: newId(), text: '' }])}>+ трудность</button>}
      {!full && <FcSuggestions items={open} onTake={(text) => write([...list, { id: newId(), text: text.slice(0, FC_MID) }])} />}
    </div>
  );
}
