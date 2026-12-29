// Поля вопроса: раскрыто одно, остальные — строками на тонких линиях.
import { LimitedTextarea } from '../../../../../shared/src/components/LimitedTextarea';
import { detectCrisisAny } from '../../../utils/crisisMarkers';
import { CrisisCard } from '../../CrisisCard';
import { FcSuggestions } from './FcSuggestions';
import { openSuggestions, takeSuggestion } from './fcSuggestText';
import type { Doc, FcTextField } from './fcTypes';

interface Props {
  fields: FcTextField[];
  folded?: string;
  openId: string | null;
  onOpen: (id: string) => void;
  doc: Doc;
  onChange: (next: Doc) => void;
}

export function FcTexts({ fields, folded, openId, onOpen, doc, onChange }: Props) {
  if (folded && openId === null) {
    return <button type="button" className="ds-link fc-fold" onClick={() => onOpen(fields[0].id)}>{folded}</button>;
  }
  return (
    <div className="fc-fields">
      {fields.map((f) => {
        const value = f.value(doc);
        if (f.id !== openId) {
          return (
            <button key={f.id} type="button" className="fc-row" aria-expanded={false} onClick={() => onOpen(f.id)}>
              <span className="fc-row-label">{f.label}</span>
              {value ? <span className="fc-row-value"><span className="fc-row-clamp">{value}</span></span> : <span className="ds-link fc-row-add">Записать</span>}
            </button>
          );
        }
        const take = (text: string) => onChange(f.set(doc, takeSuggestion(value, text, f.max)));
        const words = openSuggestions(value, f.words?.map((text) => ({ text })), f.max);
        return (
          <div key={f.id} className="fc-field">
            <div className="fc-field-box">
              <label className="fc-row-label" htmlFor={`fc-${f.id}`}>{f.label}</label>
              <LimitedTextarea id={`fc-${f.id}`} max={f.max} className="ds-textarea fc-area" rows={3} value={value}
                placeholder={f.placeholder} onChange={(e) => onChange(f.set(doc, e.target.value))} />
            </div>
            {detectCrisisAny(value) && <CrisisCard surface="note" compact />}
            {words.length > 0 && (
              <div className="fc-chips" role="group" aria-label={`Частое: ${f.label}`}>
                {words.map(({ text }) => (
                  <button key={text} type="button" className="ds-chip ds-chip--toggle fc-chip" onClick={() => take(text)}>{text}</button>
                ))}
              </div>
            )}
            <FcSuggestions items={openSuggestions(value, f.suggest, f.max)} onTake={take} />
          </div>
        );
      })}
    </div>
  );
}
