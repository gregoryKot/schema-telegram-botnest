import { PLAN_RUBRIC_LABEL, type PlanRubric } from '../../../../../shared/src/therapy/plan/planItem';
import { useTherapyClientList } from '../useTherapyClientList';
import { planAddedInfo } from './planAdded';

interface Props {
  rubric: PlanRubric;
  /** Клиенты, которым ушёл пункт. */
  clientIds: string[];
  error: string;
  busy: boolean;
  canUndo: boolean;
  onDone: () => void;
  /** Перейти на адрес, закрыв лист. */
  onOpen: (path: string) => void;
  onUndo: () => void;
}

/** Итог листа «В план»: кому добавлено, «Открыть план» (один клиент), «Готово» и «Отменить». */
export function PlanAddedBlock({ rubric, clientIds, error, busy, canUndo, onDone, onOpen, onUndo }: Props) {
  const info = planAddedInfo(useTherapyClientList(), clientIds);
  return (
    <div className="pa-block" role="status">
      <h2 className="pp-hero-title">{info.title}</h2>
      <p className="ds-sub">Добавленное стоит во вкладке «План работы» карточки клиента, в рубрике «{PLAN_RUBRIC_LABEL[rubric]}».</p>
      {error && <div className="tb-error" role="alert">{error}</div>}
      <div className="gd-acts">
        {info.planPath && <button type="button" className="ds-btn" onClick={() => onOpen(info.planPath!)}>Открыть план</button>}
        <button type="button" className={info.planPath ? 'ds-btn ds-btn--secondary' : 'ds-btn'} onClick={onDone}>Готово</button>
        {canUndo && <button type="button" className="ds-btn ds-btn--secondary" disabled={busy} aria-busy={busy || undefined} onClick={onUndo}>Отменить</button>}
      </div>
    </div>
  );
}
