import { useState } from 'react';
import '../../styles/client-practice.css'; // строка задания .cp-task и task-row.css — общие с клиентом
import '../../styles/therapist-tabs.css';
import { api, type UserTask } from '../../api';
import { HistoryConfirmDialog } from '../HistoryConfirmDialog';
import { RowMenu, RowMenuItem } from '../RowMenu';
import { todayStr } from '../../utils/format';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import { resolveTaskDisplayText } from '../../../../shared/src/tasks/taskTitle';
import { isVirtualId } from '../../../../shared/src/utils/sameId';
import { therapistClosesTask, useTherapistTaskActions } from '../../../../shared/src/therapy/useTherapistTaskActions';
import type { ClientDetail } from './clientSheetTypes';
import { isOpenStatus, orderTasks, taskMeta, taskStatus } from './taskModel';
import { TaskArt } from './TabTitle';
import { PaperEmpty } from '../art/PaperEmpty';
import { Check } from '../art/PaperArtSigns';
import { useIsMobile } from '../useIsMobile';
import { TaskStatusBadge } from '../TaskStatusBadge';
import type { AssignPreset } from './assignTemplates';
import { AssignTemplateTiles } from './AssignTemplateTiles';
import { TechniqueJournalBlock } from './TechniqueJournalBlock';
import { useTaskPlanItems } from './useTaskPlanItems';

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
  // Одна кнопка назначения: на компьютере — «+ Задание» в шапке (ClientHeader), на вкладке своей нет; на телефоне — здесь.
  const phone = useIsMobile();
  const [confirmDelete, setConfirmDelete] = useState<UserTask | null>(null);
  // Офлайн-клиенту шаблоны не подходят (shared/tasks/assignCopy): колонка — только кнопка на телефоне.
  const offline = !!selectedClient && isVirtualId(selectedClient.telegramId);
  // Активное — то, что ещё ждёт клиента; «не вышло» закрыто и не считается.
  const activeCount = clientTasks.filter(t => isOpenStatus(taskStatus(t, today))).length;
  const ordered = orderTasks(clientTasks, today);

  return (
    <div className="ds-page tb-tasks">
      <div className="tb-col">
        {clientTasks.length > 0 && (
          <div className="tb-big">
            <span className="ds-num tb-big-num">{activeCount}</span>
            <span className="tb-big-cap">
              {pluralRu(activeCount, 'активное домашнее задание', 'активных домашних задания', 'активных домашних заданий')}
            </span>
          </div>
        )}

        {clientTasks.length === 0 ? (
          <div>
            <PaperEmpty art={Check}>Нет назначенных заданий</PaperEmpty>
            {phone && <button onClick={() => onAssign()} className="ds-btn tb-mt16">Назначить первое задание</button>}
          </div>
        ) : (
          <div className="cp-task-list tb-task-list">
            {ordered.map(t => {
              const status = taskStatus(t, today);
              // Общая строка задания (task-row.css): знак, название со сроком (ярлык статуса — только у отличного от «В работе»), действия в слоте .cp-task-acts (узко —
              // второй строкой, ClientTasksTab.layout.test.tsx); список — строки между линиями на фоне страницы.
              return (
                <div key={t.id} className={`ds-card ds-card--row cp-task tb-task${status === 'done' ? ' cp-task--done' : ''}`}>
                  <TaskArt task={t} pending={status !== 'done'} />
                  <div className="cp-task-body">
                    <div className="cp-task-title tb-task-text">{resolveTaskDisplayText(t, 'full')}</div>
                    <div className="tb-task-meta">
                      <span className="tb-meta">{taskMeta(t, status, today)}</span>
                      {status !== 'active' && <TaskStatusBadge status={status} paper />}
                      {planItems.has(t.id) && (
                        <button type="button" className="ds-link pl-source" onClick={() => setClientTab('plan')}>
                          из плана: {planItems.get(t.id)} →
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="cp-task-acts">
                    {therapistClosesTask(t) && (
                      <button className="ds-btn ds-btn--sm ds-btn--secondary" disabled={actions.busyId === t.id} aria-busy={actions.busyId === t.id || undefined} onClick={() => void actions.markDone(t.id)}>
                        Отметить выполненным
                      </button>
                    )}
                    <RowMenu label={`Действия с заданием «${resolveTaskDisplayText(t, 'full')}»`} menuLabel="Действия с заданием" busy={actions.busyId === t.id}>{(pick) => <RowMenuItem onClick={pick(() => setConfirmDelete(t))}>Удалить задание</RowMenuItem>}</RowMenu>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {actions.error && !confirmDelete && <div className="tb-error" role="alert">{actions.error}</div>}
        <TechniqueJournalBlock detail={detail} takeFocus={takeJournalFocus} onOpenSession={onOpenSession} />
      </div>

      {(!offline || (phone && clientTasks.length > 0)) && (
        <div className="tb-col tb-col--tight">
          {!offline && (
            <>
              <div className="ds-h3">Назначить из шаблона</div>
              <AssignTemplateTiles onAssign={onAssign} />
            </>
          )}
          {phone && clientTasks.length > 0 && <button onClick={() => onAssign()} className="ds-btn ds-btn--secondary">+ Назначить</button>}
        </div>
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
