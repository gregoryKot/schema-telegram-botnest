import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import { planWorkLine, type PlanWorkSummary } from '../../../../../shared/src/therapy/plan/planWork';
import { PathStartEdit } from './path/PathStartEdit';
import type { PathState } from './path/usePath';
import { workedRows } from './planStatusTone';

interface Props {
  items: PlanItem[];
  work: Map<number, PlanWorkSummary>;
  /** Открыть запись сессии; нет — строки без тапа. */
  onOpenSession?: (noteId: number) => void;
  /** Старт пути виден только в раскладке «По фазам», когда путь есть. */
  path: PathState | null;
}

/** Правая колонка плана: над чем работали на сессиях и старт пути. Данные те же, что у строк плана. */
export function PlanSide({ items, work, onOpenSession, path }: Props) {
  const rows = workedRows(items, work);
  const current = path?.path ?? null;
  return (
    <aside className="pl-side" aria-label="Что делали на сессиях">
      <div className="ds-label">Что делали на сессиях</div>
      {rows.length === 0 ? (
        <p className="ds-sub">Пока пусто. Пункты, отмеченные в итогах сессии, появятся здесь.</p>
      ) : (
        <div className="pl-worked">
          {rows.map(({ item, summary }) => (
            <div key={item.id} className="pl-worked-row">
              <div className="pl-text">{item.text}</div>
              {onOpenSession
                ? <button type="button" className="ds-link pl-source pl-work" onClick={() => onOpenSession(summary.lastNoteId)}>{planWorkLine(summary)}</button>
                : <div className="ds-sub">{planWorkLine(summary)}</div>}
            </div>
          ))}
        </div>
      )}
      {path && current && <PathStartEdit startDate={current.startDate} busy={path.busy} onSave={path.setStartDate} />}
    </aside>
  );
}
