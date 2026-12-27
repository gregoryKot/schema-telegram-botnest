import { useState } from 'react';
import { api, type TherapyClientSummary } from '../../api';
import { offlineClientInvite, usePendingInvites } from '../../../../shared/src/therapy/therapyInvites';
import { SignArt } from '../art/SignArt';
import { OfflineInviteCard } from './OfflineInviteCard';

/** Офлайн-клиент: «Пригласить» (есть живое приглашение — «Приглашение») раскрывает под собой карточку приглашения.
 *  quiet — тихой ссылкой под «Первой сессией», иначе кнопкой в ряду разделов. */
export function OverviewInvite({ selectedClient, quiet = false }: { selectedClient: TherapyClientSummary; quiet?: boolean }) {
  const [open, setOpen] = useState(false);
  const invite = offlineClientInvite(usePendingInvites(api).invites, selectedClient.urlCode);
  return (
    <>
      <button type="button" className={quiet ? 'ds-link ov-link' : 'ov-chip'} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {!quiet && <SignArt sign="join" size="nav" />}
        {invite || (quiet && open) ? 'Приглашение' : quiet ? 'Пригласить в приложение' : 'Пригласить'}
      </button>
      {open && <div className="tsd-fold ov-invite"><OfflineInviteCard selectedClient={selectedClient} /></div>}
    </>
  );
}
