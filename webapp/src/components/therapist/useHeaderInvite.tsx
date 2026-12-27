import { useState } from 'react';
import type { TherapyClientSummary, UserId } from '../../api';
import { OfflineInviteCard } from './OfflineInviteCard';

/** Приглашение офлайн-клиента, раскрытое из «⋯»; смена клиента сворачивает. */
export function useHeaderInvite(client: TherapyClientSummary) {
  const [inviteFor, setInviteFor] = useState<UserId | null>(null);
  return {
    openInvite: () => setInviteFor(client.urlCode),
    block: inviteFor === client.urlCode && (
      <div className="tk-invite">
        <OfflineInviteCard selectedClient={client} />
        <button type="button" className="ds-btn ds-btn--secondary tk-meet-done" onClick={() => setInviteFor(null)}>Готово</button>
      </div>
    ),
  };
}
