import type { ReactNode } from 'react';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import { planWorkLine, type PlanWorkSummary } from '../../../../../shared/src/therapy/plan/planWork';
import { useTr } from '../../../utils/addressForm';
import { planWorkFeed } from './planModel';

interface Props {
  items: PlanItem[];
  work: ReadonlyMap<number, PlanWorkSummary>;
  /** Открыть запись сессии; нет — строки без тапа. */
  onOpenSession?: (noteId: number) => void;
  /** Старт пути под списком (есть путь). */
  start?: ReactNode;
}

/** Боковая колонка плана: над какими пунктами работали на сессиях, свежие сверху; тап — запись сессии. */
export function PlanWorkAside({ items, work, onOpenSession, start }: Props) {
  const tr = useTr();
  const rows = planWorkFeed(items, work);
  return (
    <aside className="pl-aside" aria-label="Что делали на сессиях">
      <h3 className="ds-label">Что делали на сессиях</h3>
      {rows.length === 0 ? (
        <p className="ds-sub pl-aside-empty">
          {tr(
            'Пока пусто. В итоге сессии отметь пункты «Из плана» — здесь появится, над чем работали и когда.',
            'Пока пусто. В итоге сессии отметьте пункты «Из плана» — здесь появится, над чем работали и когда.',
          )}
        </p>
      ) : (
        <ul className="pl-feed">
          {rows.map(({ item, summary }) => {
            const meta = `${item.status === 'done' ? 'сделано · ' : ''}${planWorkLine(summary)}`;
            const text = <span className={`pl-feed-text${item.status === 'done' ? ' is-done' : ''}`}>{item.text}</span>;
            return (
              <li key={item.id} className="pl-feed-row">
                {onOpenSession ? (
                  <button type="button" className="pl-feed-btn" onClick={() => onOpenSession(summary.lastNoteId)}>{text}<span className="ds-sub">{meta}</span></button>
                ) : <>{text}<span className="ds-sub">{meta}</span></>}
              </li>
            );
          })}
        </ul>
      )}
      {start}
    </aside>
  );
}
