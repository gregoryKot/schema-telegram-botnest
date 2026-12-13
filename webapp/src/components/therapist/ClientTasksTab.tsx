import { useMemo, useState } from 'react';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import '../../styles/client-practice.css'; // .cp-task-* и task-row.css — общие с клиентом (строки практик, оверлеи)
import '../../styles/therapist-tabs.css';
import '../../styles/therapist-sessions-tasks.css';
import '../../styles/therapist-tasks-blank.css';
import { api, type UserTask } from '../../api';
import { HistoryConfirmDialog } from '../HistoryConfirmDialog';
import { todayStr } from '../../utils/format';
import { resolveTaskDisplayText } from '../../../../shared/src/tasks/taskTitle';
import { isVirtualId } from '../../../../shared/src/utils/sameId';
import type { ClientDetail } from './clientSheetTypes';
import { CLOSED_SHOWN, splitTasks } from './tasksTabModel';
import { PaperEmpty } from '../art/PaperEmpty';
import { Check } from '../art/PaperArtSigns';
import { BlankRows } from './blank/BlankRow';
import { BlankSection } from './blank/BlankSection';
import { AssignTemplateTiles } from './AssignTemplateTiles';
import type { AssignPreset } from './assignTemplates';
import { TechniqueJournalBlock } from './TechniqueJournalBlock';
import { useTaskPlanItems } from './useTaskPlanItems';
import { ClientTaskRow } from './ClientTaskRow'; import { useCardObjectFocus } from './useCardObjectFocus';
import { useTherapistTaskActions } from '../../../../shared/src/therapy/useTherapistTaskActions';

interface Props {
  detail: ClientDetail;
  /** Открыть лист назначения; шаблон передаёт тип и текст. */
  onAssign: (preset?: AssignPreset) => void;
  /** См. TechniqueJournalBlock. */
  takeJournalFocus?: () => boolean;
  onOpenSession?: (noteId: number) => void;
}

// Задания — то, что клиент делает между сессиями; ниже «На сессиях» — журнал техник (TechniqueJournalBlock).
export function ClientTasksTab({ detail, onAssign, takeJournalFocus, onOpenSession }: Props) {
  const { clientTasks, setClientTasks, selectedClient, setClientTab } = detail;
  const planItems = useTaskPlanItems(selectedClient?.telegramId, clientTasks);
  const today = todayStr();
  const actions = useTherapistTaskActions(api, setClientTasks);
  // Одна кнопка назначения — «+ Задание» шапки (ClientQuickActions, любая ширина); на вкладке своей нет.
  const [confirmDelete, setConfirmDelete] = useState<UserTask | null>(null);
  // Офлайн-клиенту шаблоны не подходят (shared/tasks/assignCopy): колонки шаблонов нет.
  const offline = !!selectedClient && isVirtualId(selectedClient.telegramId);
  // Активное — то, что ещё ждёт клиента; «не вышло» закрыто и не считается.
  const { open, closed } = splitTasks(clientTasks, today);
  const [allClosed, setAllClosed] = useState(false);
  // Задание из адреса (`?task=`) подсвечено; спрятано среди закрытых — закрытые раскрыты.
  const focusId = useCardObjectFocus('task', useMemo(() => clientTasks.map((t) => t.id), [clientTasks]), '.tb-task--focus');
  const hidden = allClosed || closed.findIndex((t) => t.id === focusId) >= CLOSED_SHOWN ? 0 : Math.max(0, closed.length - CLOSED_SHOWN);
  const shownClosed = closed.slice(0, closed.length - hidden);

  const row = (t: UserTask) => (
    <ClientTaskRow key={t.id} task={t} today={today} focus={t.id === focusId} planItem={planItems.get(t.id)} onOpenPlan={() => setClientTab('plan')}
      busy={actions.busyId === t.id} offline={offline} onMarkDone={() => void actions.markDone(t.id)} onDelete={() => setConfirmDelete(t)} />
  );

  return (
    <div className="ds-page tk-tab">
      <div className="tcp-blank tcp-blank--lead">
        <div className="tcp-blank-col">
          <BlankSection sign="check" title="Задания" meta={clientTasks.length > 0 ? open.length : undefined}>
            {clientTasks.length === 0 && <PaperEmpty art={Check}>Нет назначенных заданий</PaperEmpty>}
            <BlankRows>{[...open, ...shownClosed].map(row)}</BlankRows>
            {hidden > 0 && <button type="button" className="ds-link tcp-more tcp-blank-more" onClick={() => setAllClosed(true)}>Ещё {hidden} {pluralRu(hidden, 'сделанное или закрытое', 'сделанных и закрытых', 'сделанных и закрытых')}</button>}
            {actions.error && !confirmDelete && <div className="tb-error" role="alert">{actions.error}</div>}
          </BlankSection>
          <TechniqueJournalBlock detail={detail} takeFocus={takeJournalFocus} onOpenSession={onOpenSession} />
        </div>
        {!offline && (
          <BlankSection sign="sheets" title="Выдать новое">
            <AssignTemplateTiles onAssign={onAssign} />
          </BlankSection>
        )}
      </div>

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
