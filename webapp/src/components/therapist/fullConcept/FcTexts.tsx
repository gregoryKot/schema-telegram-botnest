// Поля вопроса: раскрыто одно, остальные — строками на тонких линиях.
import { useState } from 'react';
import { LimitedTextarea } from '../../../../../shared/src/components/LimitedTextarea';
import { detectCrisisAny } from '../../../utils/crisisMarkers';
import { CrisisCard } from '../../CrisisCard';
import { FcSuggestions } from './FcSuggestions';
import { openSuggestions, takeSuggestion } from './fcSuggestText';
import type { Doc, FcTextField } from './fcTypes';

interface Props {
  fields: FcTextField[];
  folded?: string;
  doc: Doc;
  onChange: (next: Doc) => void;
}

export function FcTexts({ fields, folded, doc, onChange }: Props) {
  const [openId, setOpenId] = useState<string | null>(() => {
    if (folded && !fields.some((f) => f.value(doc))) return null;
    return (fields.find((f) => !f.value(doc)) ?? fields[0])?.id ?? null;
  });
  if (folded && openId === null) {
    return <button type="button" className="ds-link fc-fold" onClick={() => setOpenId(fields[0].id)}>{folded}</button>;
  }
  return (
    <div className="fc-fields">
      {fields.map((f) => {
        const value = f.value(doc);
        if (f.id !== openId) {
          return (
            <button key={f.id} type="button" className="fc-row" aria-expanded={false} onClick={() => setOpenId(f.id)}>
              <span className="fc-row-label">{f.label}</span>
              <span className="fc-row-value">{value || '+'}</span>
            </button>
          );
        }
        return (
          <div key={f.id} className="fc-field">
            <label className="ds-label" htmlFor={`fc-${f.id}`}>{f.label}</label>
            <LimitedTextarea id={`fc-${f.id}`} max={f.max} className="fc-area" rows={3} value={value}
              placeholder={f.placeholder} onChange={(e) => onChange(f.set(doc, e.target.value))} />
            {detectCrisisAny(value) && <CrisisCard surface="note" compact />}
            <FcSuggestions items={openSuggestions(value, f.suggest, f.max)}
              onTake={(text) => onChange(f.set(doc, takeSuggestion(value, text, f.max)))} />
          </div>
        );
      })}
    </div>
  );
}
