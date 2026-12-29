import { useState } from 'react';
import { PendingInvitesList } from '../../../../shared/src/therapy/PendingInvitesList';
import type { PendingInvites, TherapyInvite } from '../../../../shared/src/therapy/therapyInvites';
import { SignArt } from '../art/SignArt';
import { PaperAlert } from '../paper/PaperAlert';
import { HistoryConfirmDialog } from '../HistoryConfirmDialog';
import { INVITES_LOOK } from './cabinetLook';

// Плитка «Ждут подключения» и окно отзыва: отозванный код перестаёт работать, поэтому сначала вопрос.
export function PendingInvitesTile({ pending }: { pending: PendingInvites }) {
  const [revoking, setRevoking] = useState<TherapyInvite | null>(null);
  return (
    <>
      <PendingInvitesList pending={pending} className="ds-list-row gr-row pp-paper gr-row--paper tc-invites" art={<SignArt sign={INVITES_LOOK.sign} size="row" />}
        failure={(text) => <PaperAlert sign={INVITES_LOOK.sign} title={text} />} onAskRevoke={setRevoking} />
      {revoking && (
        <HistoryConfirmDialog title="Отозвать приглашение?" message="Код перестанет действовать."
          confirmLabel="Отозвать" cancelLabel="Оставить"
          onCancel={() => setRevoking(null)} onConfirm={() => void pending.revoke(revoking.id)} />
      )}
    </>
  );
}
