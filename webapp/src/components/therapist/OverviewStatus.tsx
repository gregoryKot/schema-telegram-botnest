import { Fragment, useState, type ReactNode } from 'react';
import { api, type TherapyClientSummary } from '../../api';
import { isVirtualClient } from '../../../../shared/src/therapy/clientSheetHelpers';
import { offlineClientInvite, usePendingInvites } from '../../../../shared/src/therapy/therapyInvites';
import { todayStr } from '../../utils/format';
import type { ClientDetail } from './clientSheetTypes';
import { OfflineInviteCard } from './OfflineInviteCard';
import { overviewStatus, type StatusPart } from './overviewStatusModel';
import '../../styles/therapist-concept.css'; // tcp-status-act — действие в строке статуса

interface Props {
  selectedClient: TherapyClientSummary;
  detail: Pick<ClientDetail, 'notes' | 'clientTasks' | 'clientHistory'>;
}

function Line({ parts, children }: { parts: StatusPart[]; children?: ReactNode }) {
  return (
    <div className="tsd-status ttd-status">
      {parts.map((p, i) => (
        <Fragment key={p.text}>{i > 0 && <i aria-hidden="true" />}<span className={p.strong ? 'ov-status-strong' : undefined}>{p.text}</span></Fragment>
      ))}
      {children}
    </div>
  );
}

/** Офлайн-клиент: в строке статуса «не в приложении» (есть живое приглашение — «приглашение ждёт подключения») и
 *  действие; по клику под строкой раскрывается приглашение в тихой рамке на обе колонки. */
function OfflineStatus({ selectedClient, parts }: { selectedClient: TherapyClientSummary; parts: StatusPart[] }) {
  const [open, setOpen] = useState(false);
  const invite = offlineClientInvite(usePendingInvites(api).invites, selectedClient.telegramId);
  const state = { text: invite ? 'приглашение ждёт подключения' : 'не в приложении' };
  return (
    <>
      <Line parts={[...parts, state]}>
        <button type="button" className="ds-link tcp-status-act" aria-expanded={open} onClick={() => setOpen((v) => !v)}>{invite ? 'Показать' : 'Пригласить'}</button>
      </Line>
      {open && <div className="tsd-fold ov-wide ov-invite"><OfflineInviteCard selectedClient={selectedClient} /></div>}
    </>
  );
}

/** Строка статуса «Обзора» — первая под табами, на обе колонки: прошлая сессия, задания, просрочка, индекс.
 *  Сказать нечего и клиент с приложением — строки нет. */
export function OverviewStatus({ selectedClient, detail }: Props) {
  const offline = isVirtualClient(selectedClient);
  const parts = overviewStatus({ notes: detail.notes, tasks: detail.clientTasks, history: offline ? null : detail.clientHistory, today: todayStr() });
  if (offline) return <OfflineStatus selectedClient={selectedClient} parts={parts} />;
  return parts.length > 0 ? <Line parts={parts} /> : null;
}
