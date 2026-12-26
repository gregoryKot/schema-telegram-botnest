import type { ReactNode } from 'react';
import type { TherapyClientSummary, UserTask } from '../../api';
import { isVirtualClient } from '../../../../shared/src/therapy/clientSheetHelpers';
import { taskStatus } from '../../../../shared/src/tasks/taskStatus';
import type { SignKey } from '../../../../shared/src/theme/entityLook';
import { todayStr } from '../../utils/format';
import { SignArt } from '../art/SignArt';
import type { ClientTab } from './clientSheetTypes';
import { OverviewInvite } from './OverviewInvite';

interface Props {
  selectedClient: TherapyClientSummary;
  tasks: readonly UserTask[];
  /** «Показ экрана»: «Цель» и «Путь» — записи терапевта, их нет; просрочку клиенту не показываем. */
  sharing: boolean;
  onTab: (tab: ClientTab) => void;
}

/** Кнопки-переходы внизу «Обзора». Число у «Заданий» — только просроченные. */
export function OverviewMore({ selectedClient, tasks, sharing, onTab }: Props) {
  const today = todayStr();
  const overdue = sharing ? 0 : tasks.filter((t) => taskStatus(t, today) === 'overdue').length;
  const chip = (tab: ClientTab, sign: SignKey, label: string, extra?: ReactNode, name?: string) => (
    <button type="button" className="ov-chip" aria-label={name} onClick={() => onTab(tab)}>
      <SignArt sign={sign} size="nav" />{label}{extra}
    </button>
  );
  return (
    <div className="ov-more">
      {chip('tasks', 'check', 'Задания', overdue > 0 && <b>{overdue}</b>, overdue > 0 ? `Задания, просрочено: ${overdue}` : undefined)}
      {!sharing && chip('concept', 'horizon', 'Цель')}
      {!sharing && chip('plan', 'pattern_steps', 'Путь')}
      {isVirtualClient(selectedClient) ? <OverviewInvite selectedClient={selectedClient} /> : chip('client_notes', 'sheets', 'Записи')}
    </div>
  );
}
