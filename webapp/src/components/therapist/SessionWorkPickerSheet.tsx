import { useState } from 'react';
import { useIsMobile } from '../useIsMobile';
import { useHistorySheet } from '../../hooks/useHistorySheet';
import { BottomSheetShell } from '../BottomSheetShell';
import { WORK_OPTION_GROUPS, type WorkOption } from '../../../../shared/src/therapy/sessionWork/names';
import { filterWorkGroups } from '../../../../shared/src/therapy/sessionWork/pickerFilter';
import { isWorkGroupExpanded } from '../../../../shared/src/therapy/sessionWork/pickerGroups';

/** Поиск и свёрнутые группы видов «Что делали» — общие для листа телефона и панели компьютера. */
function SessionWorkPickerList({ onPick }: { onPick: (o: WorkOption) => void }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const searching = q.trim() !== '';
  const groups = filterWorkGroups(WORK_OPTION_GROUPS, q);
  return (
    <>
      <input className="ds-input" type="search" value={q} onChange={e => setQ(e.target.value)}
             placeholder="Найти технику или упражнение" aria-label="Поиск" />
      {groups.length === 0 && <div className="tb-meta">Ничего не нашлось</div>}
      {groups.map(group => {
        const expanded = isWorkGroupExpanded(group, open, searching);
        const options = expanded && group.options.map(o => (
          <button key={o.refId ?? o.kind} type="button" onClick={() => onPick(o)} className="sw-sheet-row">{o.name}</button>
        ));
        return (
          <div key={group.title} role="group" aria-label={group.title} className="sw-sheet-group">
            {group.options.length > 1 && (
              <button type="button" className="sw-sheet-head" aria-expanded={expanded} disabled={searching}
                      onClick={() => setOpen(open === group.title ? null : group.title)}>
                <span className="sw-sheet-title">{group.title}</span><span className="tb-meta">{group.options.length}</span>
                <span className="ds-fold-chev" aria-hidden="true" />
              </button>
            )}
            {options && <div className="sw-sheet-opts">{options}</div>}
          </div>
        );
      })}
    </>
  );
}

/** Телефон: выбор вида пункта «Что делали» листом. */
export function SessionWorkPickerSheet({ onPick, onClose }: { onPick: (o: WorkOption) => void; onClose: () => void }) {
  const goBack = useHistorySheet(onClose);
  return (
    <BottomSheetShell goBack={goBack} zIndex={300} label="Что делали: выбор">
      <div className="sw-sheet">
        <div className="ds-label">Что делали</div>
        <SessionWorkPickerList onPick={onPick} />
        <button type="button" className="ds-btn ds-btn--secondary sw-close" onClick={goBack}>Закрыть</button>
      </div>
    </BottomSheetShell>
  );
}

/** Телефон — лист; компьютер — та же механика панелью в форме (строки в две колонки). */
export function SessionWorkPicker({ onPick, onClose }: { onPick: (o: WorkOption) => void; onClose: () => void }) {
  if (useIsMobile()) return <SessionWorkPickerSheet onPick={onPick} onClose={onClose} />;
  return (
    <div className="sw-picker" role="group" aria-label="Что делали: выбор">
      <SessionWorkPickerList onPick={onPick} />
      <button type="button" className="ds-btn ds-btn--sm ds-btn--secondary sw-close" onClick={() => onClose()}>Отмена</button>
    </div>
  );
}
