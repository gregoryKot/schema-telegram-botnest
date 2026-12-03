import { useState } from 'react';
import { api, type TherapyClientSummary } from '../../api';
import { offlineClientInvite, usePendingInvites } from '../../../../shared/src/therapy/therapyInvites';
import { OfflineInviteCard } from './OfflineInviteCard';
import { OverviewLine } from './OverviewLine';

/** Офлайн-клиент: строка «Не в приложении · Пригласить →» (есть живое приглашение — «ждёт подключения · Показать →»);
 *  по клику под ней раскрывается ссылка-приглашение. */
export function OverviewInviteLine({ selectedClient }: { selectedClient: TherapyClientSummary }) {
  const [open, setOpen] = useState(false);
  const invite = offlineClientInvite(usePendingInvites(api).invites, selectedClient.telegramId);
  return (
    <section className="tk-sec">
      <OverviewLine
        text={invite ? 'Приглашение ждёт подключения' : 'Не в приложении'}
        action={invite ? 'Показать →' : 'Пригласить →'}
        onAction={() => setOpen((v) => !v)}
      />
      {open && <OfflineInviteCard selectedClient={selectedClient} />}
    </section>
  );
}
