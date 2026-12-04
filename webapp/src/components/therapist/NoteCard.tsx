import { fmtDate, momentDayKey } from '../../utils/format';
import { pressable } from '../../utils/a11y';
import { SignArt } from '../art/SignArt';
import { Pebbles } from '../art/PaperArt';
import { GuideTerm } from './guide/GuideTerm';
import { noteLook } from './noteLook';
import type { NoteItem } from './notesModel';

// Запись клиента (стиль D): знак типа (noteLook) · тип капителью, заголовок serif, текст · дата справа.
// Карточка схемы или режима — строкой свёртки: заголовок, под ним тип и дата обновления. Тап раскрывает текст и поля.
export function NoteCard({ item, expanded, onToggle }: { item: NoteItem; expanded: boolean; onToggle: () => void }) {
  const look = noteLook(item.kind);
  const card = item.date == null;
  const sub = card && item.updatedAt ? `${item.typeLabel} · обновлена ${fmtDate(momentDayKey(item.updatedAt))}` : item.typeLabel;
  return (
    <div className={`tb-note${card ? ' tb-note--card' : ''}`} aria-expanded={expanded} {...pressable(onToggle)}>
      <div className="tb-note-head">
        <span className="pp-row-art" aria-hidden="true">{look.filled ? <Pebbles size="row" filled={3} /> : <SignArt sign={look.sign} size="row" />}</span>
        <div className="tb-note-main">
          {!card && <span className="tb-note-type">{item.typeLabel}</span>}
          <span className="tb-note-title">{item.term ? <GuideTerm {...item.term} stop>{item.title}</GuideTerm> : item.title}</span>
          {card && <span className="tb-note-sub">{sub}</span>}
          {item.excerpt && <span className={`tb-note-text${expanded ? '' : ' is-clamped'}`}>{item.excerpt}</span>}
        </div>
        {item.date && <span className="tb-note-date">{fmtDate(item.date)}</span>}
      </div>
      {expanded && item.fields.length > 0 && (
        <div className="tb-fields">
          {item.fields.map(f => (
            <div key={f.label}><div className="ds-label tb-field-label">{f.label}</div><div className="tb-field-val">{f.val}</div></div>
          ))}
        </div>
      )}
    </div>
  );
}
