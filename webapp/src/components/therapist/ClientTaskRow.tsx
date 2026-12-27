import type { UserTask } from '../../api';
import { ENTITY_LOOK } from '../../../../shared/src/theme/entityLook';
import { resolveTaskDisplayText } from '../../../../shared/src/tasks/taskTitle';
import { therapistClosesTask } from '../../../../shared/src/therapy/useTherapistTaskActions';
import { RowMenu, RowMenuItem } from '../RowMenu';
import { TaskProgressBar } from '../TaskProgressBar';
import { TaskStatusBadge } from '../TaskStatusBadge';
import { BlankChip, BlankRow } from './blank/BlankRow';
import { taskSheets } from '../../worksheets/taskSheets';
import { useSheetDownload } from '../../worksheets/useSheetDownload';
import { isOpenStatus, taskStatus } from './taskModel';
import { taskDueLabel } from './tasksTabModel';
import { TaskArt } from './TabTitle';
import { FoldedTaskTitle } from './FoldedTaskTitle';

interface Props {
  task: UserTask;
  today: string;
  /** Название пункта плана, из которого задание: строка «из плана: … →». */
  planItem?: string;
  onOpenPlan?: () => void;
  busy?: boolean; offline?: boolean; // офлайн-клиент: выполненным задание отмечает терапевт
  onMarkDone?: () => void;
  /** Нет — строка без действий. focus — задание из адреса (`?task=`): подсвечено. */
  onDelete?: () => void; focus?: boolean;
}

/** Строка задания вкладки «Задания» в языке «бланка»: плашка со знаком, название, срок справа (просрочено — цветом внимания;
 *  закрытое — когда закрыто), под названием «из плана», полоска дней серии и ярлык «Не вышло» (остальное статусы говорит срок справа), действия — ячейка после срока. */
export function ClientTaskRow({ task: t, today, planItem, onOpenPlan, busy = false, offline = false, onMarkDone, onDelete, focus = false }: Props) {
  const status = taskStatus(t, today);
  const sheets = taskSheets(t);
  const sheet = useSheetDownload('task');
  const sub = (planItem !== undefined || isOpenStatus(status) || status === 'failed' || sheet.note !== null) && (
    <span className="tb-task-sub">
      {status === 'failed' && <TaskStatusBadge status={status} paper />}
      {planItem !== undefined && <button type="button" className="ds-link pl-source" onClick={onOpenPlan}>из плана: {planItem} →</button>}
      {isOpenStatus(status) && <TaskProgressBar task={t} />}
      {sheet.note && <span role="status">{sheet.note}</span>}
    </span>
  );
  const actions = onDelete && (
    <>
      {therapistClosesTask(t, offline) && <button className="ds-btn ds-btn--sm ds-btn--secondary" disabled={busy} aria-busy={busy || undefined} onClick={onMarkDone}>Отметить выполненным</button>}
      <RowMenu label={`Действия с заданием «${resolveTaskDisplayText(t, 'full')}»`} menuLabel="Действия с заданием" busy={busy}>{(pick) => (
        <>
          {sheets.map((s) => <RowMenuItem key={s.label} onClick={pick(() => void sheet.download(s.request))}>{sheets.length > 1 ? `PDF: ${s.label}` : 'Скачать бланк PDF'}</RowMenuItem>)}
          <RowMenuItem onClick={pick(onDelete)}>Удалить задание</RowMenuItem>
        </>
      )}</RowMenu>
    </>
  );
  return (
    <BlankRow className={focus ? 'tb-task--focus' : undefined}
      lead={<BlankChip hue={ENTITY_LOOK.task.hue}><TaskArt task={t} pending={status !== 'done'} /></BlankChip>}
      title={<FoldedTaskTitle task={t} />} sub={sub || undefined}
      right={taskDueLabel(t, status, today)?.replace(/(\d) (?=\p{L})/gu, '$1\u00a0')} att={status === 'overdue'} done={!isOpenStatus(status)} actions={actions || undefined}
    />
  );
}
