// Что уже есть о клиенте — цитатой с источником; в ответ попадает только по тапу.
import type { FcSuggestion } from './fcTypes';

export function FcSuggestions({ items, onTake }: { items: FcSuggestion[]; onTake: (text: string) => void }) {
  if (items.length === 0) return null;
  return (
    <ul className="fc-quotes">
      {items.map((s) => (
        <li key={s.text} className="fc-quote">
          <div className="fc-quote-body">
            <p className="fc-quote-text">«{s.text}»</p>
            <p className="ds-sub">{s.from}</p>
          </div>
          <button type="button" className="ds-link fc-take" aria-label={`Взять: ${s.text}`} onClick={() => onTake(s.text)}>+ Взять</button>
        </li>
      ))}
    </ul>
  );
}
