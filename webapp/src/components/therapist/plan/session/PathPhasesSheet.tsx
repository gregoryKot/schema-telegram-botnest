import { useState } from 'react';
import { PATH_PHASES_MAX } from '../../../../../../shared/src/therapy/path/pathModel';
import { HistoryConfirmDialog } from '../../../HistoryConfirmDialog';
import { ConceptFullscreenSheet } from '../../ConceptFullscreenSheet';
import { PathPhaseForm } from '../path/PathPhaseForm';
import type { PhaseRow } from '../path/pathView';
import type { PathState } from '../path/usePath';

/** «Изменить фазы»: правка, порядок, добавление и удаление — отдельным листом, чтобы не теснить вкладку. */
export function PathPhasesSheet({ path, rows, onClose }: { path: PathState; rows: PhaseRow[]; onClose: () => void }) {
  // открытая форма: id фазы или 'new'; одна за раз
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [removing, setRemoving] = useState<PhaseRow | null>(null);
  const open = (id: number | 'new') => { path.clearError(); setEditing(id); };
  return (
    <ConceptFullscreenSheet title="Изменить фазы" label="Путь клиента" column={680} closeLabel="Закрыть" onClose={onClose} panel>
      <div className="ph-create">
        <h2 className="ps-title">Фазы пути</h2>
        {rows.length === 0 && <p className="ds-sub">В пути пока нет фаз.</p>}
        <ul className="ps-rows">
          {rows.map((r) => (
            <li key={r.phase.id} className="ps-phase">
              {editing === r.phase.id ? (
                <PathPhaseForm initial={r.phase} busy={path.busy} onClose={() => setEditing(null)} onSave={(body) => path.patchPhase(r.phase.id, body)} />
              ) : (
                <>
                  <span className="ps-row-main ps-text">{r.phase.name}</span>
                  <button type="button" className="ps-link" aria-label={`Изменить фазу «${r.phase.name}»`} onClick={() => open(r.phase.id)}>Изменить</button>
                  <button type="button" className="ds-btn ds-btn--icon ps-x" aria-label={`Фазу «${r.phase.name}» выше`} disabled={path.busy || !r.canUp} onClick={() => void path.movePhase(r.phase.id, -1)}>↑</button>
                  <button type="button" className="ds-btn ds-btn--icon ps-x" aria-label={`Фазу «${r.phase.name}» ниже`} disabled={path.busy || !r.canDown} onClick={() => void path.movePhase(r.phase.id, 1)}>↓</button>
                  <button type="button" className="ds-btn ds-btn--icon ps-x" aria-label={`Удалить фазу «${r.phase.name}»`} disabled={path.busy} onClick={() => { path.clearError(); setRemoving(r); }}>×</button>
                </>
              )}
            </li>
          ))}
        </ul>
        {editing === 'new' ? (
          <PathPhaseForm busy={path.busy} onClose={() => setEditing(null)} onSave={(body) => path.addPhase({ ...body, templatePhaseId: null })} />
        ) : rows.length < PATH_PHASES_MAX && (
          <button type="button" className="ps-link" onClick={() => open('new')}>+ Добавить фазу</button>
        )}
        {path.error && !removing && <div className="tb-error" role="alert">{path.error}</div>}
      </div>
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
    </ConceptFullscreenSheet>
  );
}
