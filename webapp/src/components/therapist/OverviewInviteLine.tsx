import { useState } from 'react';
import { api, type TherapyClientSummary } from '../../api';
import { offlineClientInvite, usePendingInvites } from '../../../../shared/src/therapy/therapyInvites';
import { OfflineInviteCard } from './OfflineInviteCard';
import { OverviewSheet } from './OverviewSheet';

/** Офлайн-клиент: лист «Не в приложении» с «Пригласить →» (есть живое приглашение — «ждёт подключения», «Показать →»);
 *  по клику в нём раскрывается ссылка-приглашение. */
export function OverviewInviteLine({ selectedClient }: { selectedClient: TherapyClientSummary }) {
  const [open, setOpen] = useState(false);
  const invite = offlineClientInvite(usePendingInvites(api).invites, selectedClient.telegramId);
  return (
    <OverviewSheet
      kind="invite" title={invite ? 'Приглашение ждёт подключения' : 'Не в приложении'}
      aside={<button type="button" className="ds-link ov2-act" aria-expanded={open} onClick={() => setOpen((v) => !v)}>{invite ? 'Показать →' : 'Пригласить →'}</button>}
    >
      {open && <OfflineInviteCard selectedClient={selectedClient} />}
    </OverviewSheet>
  );
}
