import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import type { TermGroup } from '../clientOverviewModel';
import { domainLook, modeGroupLook } from '../../../../../shared/src/theme/entityLook';
import { SignArt } from '../../art/SignArt';
import '../../../styles/therapist-concept.css';

/** Просьба открыть запись из сводки «Коротко»; `n` растёт с каждым тапом. */
export interface RecordFocus { kind: 'schema' | 'mode'; id: string; n: number }
const rowId = (kind: string, id: string) => `tcp-rec-${kind}-${id}`;

// Группа (домен, группа режимов) — бумажная карточка оттенка группы со знаком и serif-названием, как группа справочника;
// запись — строка между тонкими линиями: название, превью и шеврон (вниз — свёрнуто, вверх — раскрыто, как у ds-fold);
// тап раскрывает редактор в той же карточке, карточка с раскрытой записью встаёт на весь ряд.
export function RecordGroups({ kind, focus, groups, preview, editor }: {
  kind: RecordFocus['kind'];
  focus?: RecordFocus | null;
  groups: TermGroup[];
  preview: (id: string) => string;
  editor: (id: string, close: () => void) => ReactNode;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  // Тап в сводке: запись раскрывается; уже раскрытую — прокрутка (свежераскрытый редактор едет к глазам сам).
  // Номер, с которым смонтировались, считается обработанным: «Готово» у карточки не воскрешает старый тап.
  const [seen, setSeen] = useState(focus?.n ?? 0);
  const [scrollTo, setScrollTo] = useState<string | null>(null);
  if (focus && focus.n !== seen) {
    setSeen(focus.n);
    if (focus.kind === kind && groups.some((g) => g.items.some((s) => s.id === focus.id))) {
      if (openId === focus.id) setScrollTo(focus.id);
      else { setOpenId(focus.id); setScrollTo(null); }
    }
  }
  useEffect(() => {
    if (scrollTo) document.getElementById(rowId(kind, scrollTo))?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }, [scrollTo, seen, kind]);
  if (groups.length === 0) return null;
  return (
    <div className="tcp-rec">
      {groups.map((g) => {
        const look = kind === 'schema' ? domainLook(g.id) : modeGroupLook(g.id);
        const hasOpen = g.items.some((s) => s.id === openId);
        return (
          <section key={g.id} className={`pp-paper tcp-rec-dom${hasOpen ? ' is-open' : ''}`} style={{ '--h': look?.hue ?? g.hue } as CSSProperties}>
            <div className="tcp-rec-head">
              {look?.sign && <span className="tcp-rec-mark" aria-hidden><SignArt sign={look.sign} size="row" /></span>}
              <h4 className="tcp-rec-title">{g.name}</h4>
            </div>
            <ul className="tcp-rec-list">
              {g.items.map((s) => {
                const open = openId === s.id;
                const text = preview(s.id);
                return (
                  <li key={s.id} id={rowId(kind, s.id)} className={open ? 'is-open' : undefined}>
                    <button type="button" className="tcp-rec-row" aria-expanded={open} onClick={() => setOpenId(open ? null : s.id)}>
                      <span className="tcp-rec-main">
                        <span className="tcp-rec-name">{s.name}</span>
                        {text && <span className="tcp-rec-text">{text}</span>}
                      </span>
                      <span className="ds-fold-chev" aria-hidden />
                    </button>
                    {open && editor(s.id, () => setOpenId(null))}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
