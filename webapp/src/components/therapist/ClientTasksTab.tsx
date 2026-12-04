import { useState, type CSSProperties } from 'react';
import '../../styles/client-practice.css'; // строка задания .cp-task и task-row.css — общие с клиентом
import '../../styles/therapist-tabs.css';
import '../../styles/therapist-sessions-tasks.css';
import { api, type UserTask } from '../../api';
import { HistoryConfirmDialog } from '../HistoryConfirmDialog';
import { fmtDate, todayStr } from '../../utils/format';
import { ENTITY_LOOK } from '../../../../shared/src/theme/entityLook';
import { Disclosure } from '../../../../shared/src/components/Disclosure';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import { resolveTaskDisplayText } from '../../../../shared/src/tasks/taskTitle';
import { isVirtualId } from '../../../../shared/src/utils/sameId';
import type { ClientDetail } from './clientSheetTypes';
import { splitTasks } from './tasksTabModel';
import { PaperEmpty } from '../art/PaperEmpty';
import { Check } from '../art/PaperArtSigns';
import { ASSIGN_TEMPLATES, type AssignPreset } from './assignTemplates';
import { AssignTemplateTiles } from './AssignTemplateTiles';
import { TechniqueJournalBlock } from './TechniqueJournalBlock';
import { useTaskPlanItems } from './useTaskPlanItems';
import { ClientTaskRow } from './ClientTaskRow';
import { useTherapistTaskActions } from '../../../../shared/src/therapy/useTherapistTaskActions';

/** Свёртка вкладки — строка ≥44 с шевроном, как «Коротко» концептуализации (стиль D). */
const FOLD = { root: 'tsd-fold', btn: 'ds-list-row ds-list-row--hover tsd-fold-head', label: 'tsd-fold-label', chev: 'ds-fold-chev tsd-chev', body: 'tsd-fold-body' };

interface Props {
  detail: ClientDetail;
  /** Открыть лист назначения; шаблон передаёт тип и текст. */
  onAssign: (preset?: AssignPreset) => void;
  onTasksChanged?: () => void;
  /** См. TechniqueJournalBlock. */
  takeJournalFocus?: () => boolean;
  onOpenSession?: (noteId: number) => void;
}

// Задания — то, что клиент делает между сессиями; ниже «На сессиях» — журнал техник (TechniqueJournalBlock).
export function ClientTasksTab({ detail, onAssign, onTasksChanged, takeJournalFocus, onOpenSession }: Props) {
  const { clientTasks, setClientTasks, selectedClient, setClientTab } = detail;
  const planItems = useTaskPlanItems(selectedClient?.telegramId, clientTasks);
  const today = todayStr();
  const actions = useTherapistTaskActions(api, setClientTasks, onTasksChanged); // успех перечитывает доску «Задания»
  // Одна кнопка назначения — «+ Задание» шапки (ClientQuickActions, любая ширина); на вкладке своей нет.
  const [confirmDelete, setConfirmDelete] = useState<UserTask | null>(null);
  // Офлайн-клиенту шаблоны не подходят (shared/tasks/assignCopy): колонки шаблонов нет.
  const offline = !!selectedClient && isVirtualId(selectedClient.telegramId);
  // Активное — то, что ещё ждёт клиента; «не вышло» закрыто и не считается.
  const { open, closed, doneMonth, lastClosed } = splitTasks(clientTasks, today);

  const row = (t: UserTask) => (
    <ClientTaskRow key={t.id} task={t} today={today} planItem={planItems.get(t.id)} onOpenPlan={() => setClientTab('plan')}
      busy={actions.busyId === t.id} onMarkDone={() => void actions.markDone(t.id)} onDelete={() => setConfirmDelete(t)} />
  );

  return (
    <div className="ds-page tb-tasks">
      {clientTasks.length > 0 && (
        <div className="tsd-status ttd-status">
          <span>{open.length} {pluralRu(open.length, 'активное', 'активных', 'активных')}</span>
          <i aria-hidden="true" />
          <span>сделано за месяц: {doneMonth}</span>
        </div>
      )}
      <div className="tb-col ttd-col">
        {clientTasks.length === 0 && <PaperEmpty art={Check}>Нет назначенных заданий</PaperEmpty>}
        {open.length > 0 && (
          // Цветной лист вкладки — только у заданий, которые ждут клиента.
          <section className="tsd-sheet ttd-sheet" aria-label="Активные задания" style={{ '--h': ENTITY_LOOK.task.hue } as CSSProperties}>
            <div className="cp-task-list tb-task-list ttd-list">{open.map(row)}</div>
          </section>
        )}
        {closed.length > 0 && (
          <Disclosure
            classes={FOLD}
            title={<><span className="tsd-fold-title">Сделанные и закрытые</span><span className="tsd-fold-count">{closed.length}</span></>}
            sub={lastClosed ? <span className="tsd-fold-sub">последнее {fmtDate(lastClosed)}</span> : undefined}
          >
            <div className="cp-task-list tb-task-list ttd-list">{closed.map(row)}</div>
          </Disclosure>
        )}
        {actions.error && !confirmDelete && <div className="tb-error" role="alert">{actions.error}</div>}
        <TechniqueJournalBlock detail={detail} takeFocus={takeJournalFocus} onOpenSession={onOpenSession} />
      </div>

      {!offline && (
        <aside className="tb-col tb-col--tight ttd-side">
          <Disclosure
            classes={FOLD} className="ttd-tpls" defaultOpen
            title={<><span className="tsd-fold-title">Назначить из шаблона</span><span className="tsd-fold-count">{ASSIGN_TEMPLATES.length}</span></>}
          >
            <AssignTemplateTiles onAssign={onAssign} />
          </Disclosure>
        </aside>
      )}

      {confirmDelete && (
        <HistoryConfirmDialog
          title="Удалить задание?"
          message={`«${resolveTaskDisplayText(confirmDelete, 'full')}» ${offline ? 'пропадёт из карточки' : 'пропадёт у клиента и из карточки'}. Вернуть его нельзя.`}
          confirmLabel="Удалить"
          busyLabel="Удаляю…"
          busy={actions.busyId === confirmDelete.id}
          error={actions.error}
          run={() => actions.remove(confirmDelete.id)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
