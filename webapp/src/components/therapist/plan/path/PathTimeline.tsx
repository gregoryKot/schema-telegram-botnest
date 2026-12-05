import { useState } from 'react';
import { todayStr } from '../../../../../../shared/src/utils/format';
import { PATH_PHASES_MAX, type TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import type { PathTemplate } from '../../../../../../shared/src/therapy/path/templates';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import type { RenderPlanRow } from '../planRows';
import { HistoryConfirmDialog } from '../../../HistoryConfirmDialog';
import { BlankSection } from '../../blank/BlankSection';
import { PathPhaseWork } from './PathPhaseWork';
import { PathSheets } from './PathSheets';
import { PathPhaseForm } from './PathPhaseForm';
import { PathPhaseTools } from './PathPhaseTools';
import { buildPathView, toggleCriterion, type PhaseRow } from './pathView';
import type { PlanItems } from '../usePlanItems';
import { PhaseUnphased } from './PhaseUnphased';
import type { PathState } from './usePath';

interface Props {
  path: PathState;
  plan: PlanItems;
  current: TherapyPath;
  items: PlanItem[];
  templates: PathTemplate[];
  renderRow: RenderPlanRow;
}

/** Листы фаз, под ними выбранная фаза (по умолчанию текущая, без текущей — первая незаконченная) и «Без фазы». */
export function PathTimeline({ path, plan, current, items, templates, renderRow }: Props) {
  const view = buildPathView(current, items, templates);
  const [picked, setPicked] = useState<number | null>(null);
  const selected = view.rows.find((r) => r.phase.id === picked) ?? view.rows[view.openIndex] ?? null;
  // открытая форма: id фазы или 'new'; одна за раз
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [removing, setRemoving] = useState<PhaseRow | null>(null);
  const last = view.rows.length - 1;
  const phases = view.rows.map((r) => ({ id: r.phase.id, name: r.phase.name }));
  // Бросили строку на фазу или «Без фазы» — тот же перенос, что в меню «В фазу…».
  const moveTo = (phaseId: number | null) => (itemId: number) => {
    const item = items.find((i) => i.id === itemId);
    if (item) void plan.setPhase(item, phaseId);
  };
  const addTo = (phaseId: number | null) => (text: string) => plan.addToPhase(phaseId, 'custom', text);

  const act = (row: PhaseRow) => {
    // переход — днём терапевта: он отмечает, когда фаза началась на деле
    const today = todayStr();
    if (row.action === 'advance') void path.advance(row.phase, today);
    else if (row.action === 'start') void path.startPhase(row.phase, today);
    else if (row.action === 'finish') void path.finishPhase(row.phase, today);
  };

  const tools = (row: PhaseRow) => (
    <PathPhaseTools
      name={row.phase.name} busy={path.busy} canUp={row.index > 0} canDown={row.index < last}
      onEdit={() => { path.clearError(); setEditing(row.phase.id); }}
      onMove={(dir) => void path.movePhase(row.phase.id, dir)}
      onDelete={() => { path.clearError(); setRemoving(row); }}
    />
  );
  const editedRow = view.rows.find((r) => r.phase.id === editing);

  return (
    <>
      <BlankSection sign="pattern_steps" title="Фазы">
        {view.rows.length === 0 ? <p className="ds-sub">В пути пока нет фаз.</p> : (
          <PathSheets rows={view.rows} selectedId={selected?.phase.id ?? null} onPick={setPicked} onDropItem={(phaseId, itemId) => moveTo(phaseId)(itemId)} />
        )}
        {editedRow && (
          <div className="ph-edit-card">
            <PathPhaseForm initial={editedRow.phase} busy={path.busy} onClose={() => setEditing(null)} onSave={(body) => path.patchPhase(editedRow.phase.id, body)} />
          </div>
        )}
        {editing === 'new' ? (
          <div className="ph-edit-card">
            <PathPhaseForm busy={path.busy} onClose={() => setEditing(null)} onSave={(body) => path.addPhase({ ...body, templatePhaseId: null })} />
          </div>
        ) : view.rows.length < PATH_PHASES_MAX && (
          <button type="button" className="ds-link ph-add-btn" onClick={() => { path.clearError(); setEditing('new'); }}>+ Добавить фазу</button>
        )}
      </BlankSection>
      {selected && (
        <PathPhaseWork
          row={selected} busy={path.busy} renderRow={renderRow} phases={phases} tools={tools(selected)}
          onCriterion={(n) => void path.patchPhase(selected.phase.id, { criteriaDone: toggleCriterion(selected.phase.criteriaDone, n) }, 'Не удалось отметить критерий')}
          onAction={() => act(selected)} onShift={(weeks) => void path.shiftPhase(selected.phase.id, weeks)}
          onAddItem={addTo(selected.phase.id)} addBusy={plan.busyId === 'new'}
        />
      )}
      <PhaseUnphased items={view.unphased} phases={phases} renderRow={renderRow} onDropItem={moveTo(null)} />
      {removing && (
        <HistoryConfirmDialog
          title="Удалить фазу?"
          message={`Фаза «${removing.phase.name}» пропадёт из пути.${removing.items.length > 0 ? ' Её пункты останутся в плане, в группе «Без фазы».' : ''}`}
          confirmLabel="Удалить" busyLabel="Удаляю…"
          busy={path.busy} error={path.error}
          run={() => path.removePhase(removing.phase.id)}
          onCancel={() => setRemoving(null)}
        />
      )}
    </>
  );
}
