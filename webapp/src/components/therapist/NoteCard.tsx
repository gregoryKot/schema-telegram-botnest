import { fmtDate, momentDayKey } from '../../utils/format';
import { pressable } from '../../utils/a11y';
import { SignArt } from '../art/SignArt';
import { BlankRow } from './blank/BlankRow';
import { GuideTerm } from './guide/GuideTerm';
import { noteLook } from './noteLook';
import type { NoteItem } from './notesModel';

// Запись клиента — строка «бланка»: дата и знак типа · заголовок (под ним начало текста) · тип справа. У карточки схемы
// или режима даты записи нет: справа «обновлена …». Тап раскрывает текст и поля на всю ширину под строкой.
export function NoteCard({ item, expanded, onToggle }: { item: NoteItem; expanded: boolean; onToggle: () => void }) {
  const look = noteLook(item.kind);
  const card = item.date == null;
  const right = card && item.updatedAt ? `обновлена ${fmtDate(momentDayKey(item.updatedAt))}` : item.typeLabel;
  return (
    <div className="tn-note">
      <BlankRow className="tn-tap" rowProps={{ 'aria-expanded': expanded, ...pressable(onToggle) }}
        lead={<>{item.date && <span className="tcp-row-date">{fmtDate(item.date)}</span>}<SignArt sign={look.sign} size="nav" count={look.filled ? 3 : undefined} /></>}
        title={item.term ? <GuideTerm {...item.term} stop>{item.title}</GuideTerm> : item.title}
        sub={!expanded && item.excerpt ? item.excerpt : undefined} right={right} />
      {expanded && (item.excerpt || item.fields.length > 0) && (
        <div className="tn-body">
          {item.excerpt && <p className="tn-text">{item.excerpt}</p>}
          {item.fields.length > 0 && (
            <div className="tn-fields">
              {item.fields.map(f => (
                <div key={f.label}><div className="ds-label tn-field-label">{f.label}</div><div className="tn-field-val">{f.val}</div></div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
