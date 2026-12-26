import { useRef, useState } from 'react';
import type { TherapyClientSummary } from '../../../../api';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import type { PlanWorkSummary } from '../../../../../../shared/src/therapy/plan/planWork';
import type { TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import { RowMenu, RowMenuItem } from '../../../RowMenu';
import { ConceptFullscreenSheet, type SheetBack } from '../../ConceptFullscreenSheet';
import { isVirtualClient } from '../../clientSheetHelpers';
import { PathRemove } from '../path/PathRemove';
import { PathSaveTemplate } from '../path/PathSaveTemplate';
import { PathStartEdit } from '../path/PathStartEdit';
import { usePathPrint } from '../path/usePathPrint';
import type { PhaseRow } from '../path/pathView';
import type { PathState } from '../path/usePath';
import { PathPhasesSheet } from './PathPhasesSheet';

interface Props {
  client: TherapyClientSummary;
  path: PathState;
  current: TherapyPath;
  rows: PhaseRow[];
  items: readonly PlanItem[];
  work: ReadonlyMap<number, PlanWorkSummary>;
  /** «Вернуть фазу „…“» — последнюю пройденную. */
  onReopen: (row: PhaseRow) => void;
  onRemoved: () => void;
}

type Open = 'phases' | 'start' | 'template' | 'remove' | null;

/** «···» пути: редкие действия и их листы. */
export function PathMenu({ client, path, current, rows, items, work, onReopen, onRemoved }: Props) {
  const [open, setOpen] = useState<Open>(null);
  const print = usePathPrint({ client, path: current, items, work });
  const reopen = rows.find((r) => r.action === 'reopen');
  const show = (next: Open) => () => { path.clearError(); setOpen(next); };
  const close = () => setOpen(null);
  // формы внутри листа закрывают его через goBack: запись истории снимается
  const back = useRef<SheetBack | null>(null);
  const done = () => back.current?.();
  return (
    <>
      <RowMenu label="Ещё действия с путём" menuLabel="Действия с путём" busy={path.busy}>
        {(pick) => (
          <>
            {reopen && <RowMenuItem onClick={pick(() => onReopen(reopen))}>Вернуть фазу «{reopen.phase.name}»</RowMenuItem>}
            <RowMenuItem onClick={pick(show('phases'))}>Изменить фазы</RowMenuItem>
            <RowMenuItem onClick={pick(show('start'))}>Изменить старт</RowMenuItem>
            {!isVirtualClient(client) && (
              <RowMenuItem onClick={pick(() => void path.setShown(!current.shownToClient))}>
                {current.shownToClient ? 'Скрыть путь от клиента' : 'Показать путь клиенту'}
              </RowMenuItem>
            )}
            <RowMenuItem onClick={pick(show('template'))}>Сохранить как шаблон</RowMenuItem>
            <RowMenuItem onClick={pick(print.print)}>Печать</RowMenuItem>
            <div className="ps-sep" role="separator" />
            <RowMenuItem onClick={pick(show('remove'))}><span className="ps-danger">Удалить путь</span></RowMenuItem>
          </>
        )}
      </RowMenu>
      {print.node}
      {open === 'phases' && <PathPhasesSheet path={path} rows={rows} onClose={close} />}
      {(open === 'start' || open === 'template') && (
        <ConceptFullscreenSheet title={open === 'start' ? 'Изменить старт' : 'Сохранить как шаблон'} label="Путь клиента" column={680} closeLabel="Закрыть" onClose={close} backRef={back} panel>
          <div className="ph-create">
            {open === 'start'
              ? <PathStartEdit startDate={current.startDate} busy={path.busy} onSave={path.setStartDate} onClose={done} />
              : <PathSaveTemplate clientId={client.urlCode} path={current} onClose={done} />}
            {path.error && <div className="tb-error" role="alert">{path.error}</div>}
          </div>
        </ConceptFullscreenSheet>
      )}
      {open === 'remove' && <PathRemove path={path} onRemoved={onRemoved} onClose={close} />}
    </>
  );
}
