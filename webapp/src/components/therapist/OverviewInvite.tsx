import { useState } from 'react';
import type { TherapyClientSummary } from '../../api';
import { OfflineInviteCard } from './OfflineInviteCard';

/** Офлайн-клиент: тихая ссылка раскрывает под собой карточку приглашения; название одно с меню «⋯» шапки. */
export function OverviewInvite({ selectedClient }: { selectedClient: TherapyClientSummary }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="ds-link ov-link" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        Пригласить в приложение
      </button>
      {open && <div className="tsd-fold ov-invite"><OfflineInviteCard selectedClient={selectedClient} /></div>}
    </>
  );
}
