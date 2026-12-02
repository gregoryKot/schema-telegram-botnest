import { useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { sheetStackOf } from '../../../hooks/historySheetStack';
import type { UserId } from '../../../api';
import { PLAN_RUBRICS, PLAN_RUBRIC_LABEL } from '../../../../../shared/src/therapy/plan/planItem';
import { ConceptFullscreenSheet, type SheetBack } from '../ConceptFullscreenSheet';
import { PlanClientPicker } from './PlanClientPicker';
import type { PlanDraft } from '../guide/guidePlan';
import { planAddJobs } from './planAddJobs';
import { usePhasePick } from './path/usePhasePick';
import { usePlanAdd } from './usePlanAdd';
import { usePlanTwins } from './usePlanTwins';
import { PlanAddedBlock } from './PlanAddedBlock';

interface Props {
  draft: PlanDraft;
  /** Справочник открыт из карточки — клиент известен, список не показывается. */
  clientId?: UserId;
  onAdded?: () => void;
  onClose: () => void;
}

/**
 * Лист «В план» (#1337): рубрика справочника по частям, каждая отмеченная часть уходит в план отдельным пунктом
 * (правится потом через «···» в строке). Из общего справочника — выбор клиентов, можно нескольких.
 * Рубрику, подобранную по тексту (`pickRubric`), можно сменить; у кого такая часть уже стоит — второй раз не
 * добавляется; «Отменить» на итоге убирает всё добавленное этим действием.
 * Ложится поверх листа статьи: та же панель, позже в DOM.
 */
export function PlanAddSheet({ draft, clientId, onAdded, onClose }: Props) {
  const back = useRef<SheetBack | null>(null);
  const [checked, setChecked] = useState(() => draft.parts.map(() => true));
  const [picked, setPicked] = useState<string[]>(clientId != null ? [String(clientId)] : []);
  const pick = usePhasePick(picked.length === 1 ? picked[0] : null, draft.sourceAddress);
  const [rubric, setRubric] = useState(draft.rubric);
  const [added, setAdded] = useState<number[] | null>(null); // id добавленных пунктов; null — ещё не добавляли
  const twins = usePlanTwins(picked, draft.sourceAddress);
  const navigate = useNavigate(), location = useLocation();
  // Закрыть свой лист и перейти; есть лист-родитель — его запись истории заменяется страницей, «Назад» не упирается в мёртвую запись листа.
  const openPath = (path: string) => back.current?.(() => navigate(path, { replace: sheetStackOf(location.state).length > 1 }));
  const [addedFor, setAddedFor] = useState<string[]>([]); // клиенты, которым ушёл пункт

  const togglePart = (i: number) => {
    setChecked(checked.map((c, j) => (j === i ? !c : c)));
  };
  const toggleClient = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const { jobs, done, partial } = planAddJobs(
    draft.parts.filter((_, i) => checked[i]), picked, twins.has,
    { rubric, sourceAddress: draft.sourceAddress, ...(pick.phaseId != null && { phaseId: pick.phaseId }) },
  );
  const skipped = done.length;
  const { busy, error, save, undo } = usePlanAdd({ added, setAdded, onAdded });
  const add = () => { if (jobs.length > 0) { setAddedFor([...new Set(jobs.flatMap((j) => j.clientIds))]); void save(jobs); } };

  return (
    <ConceptFullscreenSheet title={`В план: ${draft.label}`} label="В план" column={680} closeLabel="Закрыть" onClose={onClose} backRef={back} panel>
      <div className="gd-page pa-page">
        {added ? (
          <PlanAddedBlock rubric={rubric} clientIds={addedFor} error={error} busy={busy} canUndo={added.length > 0} onDone={() => back.current?.()} onOpen={openPath} onUndo={() => void undo()} />
        ) : (
          <>
            <div className="pa-block">
              <h2 className="pp-hero-title">{draft.label}</h2>
              <p className="ds-sub">{draft.parts.length > 1 ? 'Каждая отмеченная часть станет отдельным пунктом' : 'Пункт попадёт'} во вкладку «План работы» карточки клиента, в рубрику «{PLAN_RUBRIC_LABEL[rubric]}». Клиент план не видит.</p>
            </div>
            {draft.parts.length > 1 && (
              <fieldset className="pa-block pa-set">
                <legend className="ds-label">Что взять</legend>
                {draft.parts.map((part, i) => (
                  <label key={i} className="pa-check">
                    <input type="checkbox" checked={checked[i]} onChange={() => togglePart(i)} />
                    <span>{part}</span>
                  </label>
                ))}
              </fieldset>
            )}
            {draft.pickRubric && (
              <label className="pa-block">
                <span className="ds-label">Рубрика плана</span>
                <select className="ds-input" value={rubric} onChange={(e) => setRubric(e.target.value as typeof rubric)}>
                  {PLAN_RUBRICS.map((r) => <option key={r} value={r}>{PLAN_RUBRIC_LABEL[r]}</option>)}
                </select>
              </label>
            )}
            {clientId == null && (
              <PlanClientPicker picked={picked} onToggle={toggleClient} />
            )}
            {pick.phases.length > 0 && (
              <label className="pa-block">
                <span className="ds-label">Фаза пути</span>
                <select className="ds-input" value={pick.phaseId ?? ''} onChange={(e) => pick.setPhaseId(e.target.value ? Number(e.target.value) : null)}>
                  {pick.phases.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  <option value="">Без фазы</option>
                </select>
              </label>
            )}
            {(skipped > 0 || partial.length > 0) && (
              <p className="ds-sub" role="status">
                {clientId != null || picked.length === 1
                  ? (jobs.length > 0 ? 'Часть пунктов уже стоит в плане — второй раз не добавятся.' : 'Такой пункт уже стоит в плане — второй раз не добавится.')
                  : skipped > 0 ? `Такой пункт уже стоит в плане у ${skipped} из ${picked.length} — им второй раз не добавится.` : 'Часть пунктов уже стоит в плане у кого-то из выбранных — второй раз не добавятся.'}
              </p>
            )}
            {error && <div className="tb-error" role="alert">{error}</div>}
            <div>
              <button
                type="button" className="ds-btn" disabled={jobs.length === 0 || busy}
                aria-busy={busy || undefined} onClick={add}
              >
                Добавить в план
              </button>
            </div>
          </>
        )}
      </div>
    </ConceptFullscreenSheet>
  );
}
