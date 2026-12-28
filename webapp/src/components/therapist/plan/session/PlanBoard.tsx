import { useRef, useState, type ReactNode } from 'react'; import { PaperAlert } from '../../../paper/PaperAlert';
import type { TherapyClientSummary } from '../../../../api';
import type { TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import type { PathTemplate } from '../../../../../../shared/src/therapy/path/templates';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import type { PlanWorkSummary } from '../../../../../../shared/src/therapy/plan/planWork';
import { momentDayKey } from '../../../../../../shared/src/utils/momentDate';
import { formatDateString } from '../../../../../../shared/src/utils/calendarDate';
import { PathCreateFlow } from '../path/PathCreateFlow';
import { PathOverdueNote } from '../path/PathOverdueNote';
import { PathPhaseAsk } from '../path/PathPhaseAsk';
import { buildPathView, toggleCriterion } from '../path/pathView';
import type { PathState } from '../path/usePath';
import { BoardSheet } from './BoardSheet';
import { afterColon } from './listText';
import { PhaseAddItem } from '../path/PhaseAddItem';
import { boardModel, sessionEyebrow, titleOfAddress } from './boardModel';
import { PathMenu } from './PathMenu';
import { PhaseCriteria } from './PhaseCriteria';
import { PhaseStrip } from './PhaseStrip';
import { PlanList } from './PlanList';
import type { PlanDeps } from './planDeps';
import { freshPath, shortPhaseName, type SheetClock } from './sessionModel';
import { usePhaseStep } from './usePhaseStep';

interface Props {
  client: TherapyClientSummary;
  path: PathState;
  /** Пути нет или он не загрузился — без ленты и критериев. */
  current: TherapyPath | null;
  items: PlanItem[];
  deps: PlanDeps;
  templates: PathTemplate[];
  clock: SheetClock;
  work: ReadonlyMap<number, PlanWorkSummary>;
  inTherapy: boolean;
  /** «Собрать путь» на вкладке без пути. */
  lead?: ReactNode;
}

/** Вкладка с путём или пунктами: лента фаз, лист ближайшей сессии, под ним фаза и критерии перехода. */
export function PlanBoard({ client, path, current, items, deps, templates, clock, work, inTherapy, lead }: Props) {
  // пункт из адреса открывает свою фазу
  const [picked, setPicked] = useState<number | null>(() => items.find((i) => i.id === deps.focusId)?.phaseId ?? null);
  const [rebuild, setRebuild] = useState(false);
  const criteria = useRef<HTMLElement>(null);
  const view = current ? buildPathView(current, items, templates) : null;
  const m = boardModel(view, picked, items, clock, deps);
  const step = usePhaseStep(path, deps.plan, view?.rows ?? [], m.fillFor, () => setPicked(null));
  const { shown, working } = m;
  const { justClosed, asking } = step;
  const fresh = !!current && freshPath(current, items, clock);
  const first = !!current && momentDayKey(current.createdAt) === clock.today && working?.index === 0 && clock.notes.length === 0;
  const shownCriteria = shown?.tpl?.transition ?? [];
  const checked = shown?.phase.criteriaDone ?? [];
  const nextRow = shown && view ? view.rows[shown.index + 1] : undefined;
  const stepLabel = { advance: nextRow && `Перейти к фазе «${shortPhaseName(nextRow.phase, nextRow.tpl)}»`, finish: 'Завершить фазу', start: shown && `Начать фазу «${shortPhaseName(shown.phase, shown.tpl)}»`, reopen: undefined };
  const label = shown?.action ? stepLabel[shown.action] : undefined;

  return (
    <div className="ps">
      {lead}
      {current && view && (
        <>
          <PhaseStrip
            rows={view.rows} shownId={shown?.phase.id ?? null} onPick={setPicked}
            menu={<PathMenu client={client} path={path} current={current} rows={view.rows} items={items} work={work} onReopen={step.act} onRemoved={deps.plan.reload} />}
          />
          {shown && !m.isWorking && (
            <p className="ps-where">
              {shown.done ? 'Пройдена' : 'Впереди'}: {shortPhaseName(shown.phase, shown.tpl)} · фаза {shown.index + 1} из {view.rows.length} ·{' '}
              <button type="button" className="ps-link ps-where-back" onClick={() => setPicked(working?.phase.id ?? null)}>{working ? 'К идущей фазе' : 'К листу сессии'}</button>
            </p>
          )}
          {shown && m.isWorking && (
            <p className="ps-where">
              {shortPhaseName(shown.phase, shown.tpl)} · фаза {shown.index + 1} из {view.rows.length}
              {shownCriteria.length > 0 && (
                <> · <button type="button" className="ps-link" onClick={() => criteria.current?.scrollIntoView?.({ block: 'start' })}>
                  {shown.criteriaDone === shownCriteria.length ? 'можно переходить' : `к переходу ${shown.criteriaDone} из ${shownCriteria.length}`} ↓
                </button></>
              )}
            </p>
          )}
        </>
      )}
      {current && fresh && (
        <p className="ps-built">
          {templates.find((t) => t.id === current.templateId)?.name ?? 'Свой путь'}, с {current.startDate === clock.today ? 'сегодняшнего дня' : formatDateString(current.startDate, { day: 'numeric', month: 'long' })}
          <button type="button" className="ps-link" onClick={() => { path.clearError(); setRebuild(true); }}>Другой путь или дата</button>
        </p>
      )}
      {justClosed && (
        <p className="ps-built" role="status">
          Фаза «{justClosed.phase.name}» пройдена.
          <button type="button" className="ps-link" disabled={path.busy} onClick={() => void step.run(justClosed)}>Вернуть</button>
        </p>
      )}
      {shown?.overdue && <PathOverdueNote overdue={shown.overdue} busy={path.busy} onShift={(weeks) => void path.shiftPhase(shown.phase.id, weeks)} />}
      {shown && !m.isWorking ? (
        <p className="ps-built ps-desk">
          Фаза «{shown.phase.name}» {shown.done ? 'пройдена' : 'впереди'}.
          <button type="button" className="ps-link" onClick={() => setPicked(working?.phase.id ?? null)}>{working ? 'К идущей фазе' : 'К листу сессии'}</button>
        </p>
      ) : (
        <BoardSheet
          eyebrow={sessionEyebrow(first, clock)}
          deps={deps} onSheet={m.onSheet} candidates={m.candidates} offers={m.offers} phaseId={working?.phase.id ?? null} done={m.done}
        />
      )}
      {shown && (
        <div className="ps-cols">
          <PlanList key={`list-${shown.phase.id}`} fold title={m.listTitle} goal={shown.phase.goal && afterColon(shown.phase.goal)} entries={m.phaseEntries} deps={deps}>
            {!m.isWorking && <PhaseAddItem busy={deps.plan.busyId !== null} onAdd={(text) => deps.plan.addToPhase(shown.phase.id, 'custom', text)} />}
          </PlanList>
          <PhaseCriteria
            key={`criteria-${shown.phase.id}`} anchor={criteria} criteria={shownCriteria} checked={checked} mistakes={shown.tpl?.mistakes ?? []} busy={path.busy}
            onToggle={(n) => void path.patchPhase(shown.phase.id, { criteriaDone: toggleCriterion(checked, n) }, 'Не удалось отметить критерий')}
            step={label ? { label, primary: shown.action === 'start', run: () => step.act(shown) } : null}
          />
        </div>
      )}
      {m.loose.length > 0 && <PlanList title={current ? 'Без фазы' : 'Пункты плана'} entries={m.loose} deps={deps} />}
      {path.error && !asking && !rebuild && <PaperAlert title={path.error} />}
      {asking && <PathPhaseAsk row={asking} busy={path.busy} error={path.error} run={() => step.run(asking)} onCancel={step.cancel} />}
      {rebuild && (
        <PathCreateFlow path={path} items={items} titleOf={titleOfAddress(deps)} inTherapy={inTherapy} onBuilt={deps.plan.reload} onClose={() => setRebuild(false)} />
      )}
    </div>
  );
}
