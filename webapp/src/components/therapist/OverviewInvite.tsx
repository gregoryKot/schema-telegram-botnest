import { useState } from 'react';
import { api, type TherapyClientSummary } from '../../api';
import { offlineClientInvite, usePendingInvites } from '../../../../shared/src/therapy/therapyInvites';
import { OfflineInviteCard } from './OfflineInviteCard';

/** Офлайн-клиент: тихая ссылка раскрывает под собой карточку приглашения (есть живое — «Приглашение»). */
export function OverviewInvite({ selectedClient }: { selectedClient: TherapyClientSummary }) {
  const [open, setOpen] = useState(false);
  const invite = offlineClientInvite(usePendingInvites(api).invites, selectedClient.urlCode);
  return (
    <>
      <button type="button" className="ds-link ov-link" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {invite || open ? 'Приглашение' : 'Пригласить в приложение'}
      </button>
      {open && <div className="tsd-fold ov-invite"><OfflineInviteCard selectedClient={selectedClient} /></div>}
    </>
  );
}
