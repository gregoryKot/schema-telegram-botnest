import { useEffect, useRef, useState } from 'react';
import type { TherapyClientSummary, UserId } from '../../api';
import { RenameDeleteMenu } from '../RenameDeleteMenu';
import { ClientTabs } from './ClientTabs';
import { clientDisplayName } from '../../../../shared/src/therapy/clientInitials';
import type { ClientDetail } from './clientSheetTypes';
import { HistoryConfirmDialog } from '../HistoryConfirmDialog';
import { CLIENT_NAME_MAX } from '../../../../shared/src/limits/textLimits';
import { removeClientConfirmCopy } from '../../../../shared/src/therapy/removeClientConfirm';
import { clientNameClass } from './clientNameFit';
import { ClientHeaderMeeting, ClientMeetingEditor } from './ClientHeaderMeeting';
import { clientMenuItems } from './clientHeaderMenu';
import { useScreenShare } from '../appShell/screenShareMode';
import { useMemoOpen } from './clientMemoOpen';
import { OfflineInviteCard } from './OfflineInviteCard';
import '../../styles/therapist-card.css';

interface Props { selectedClient: TherapyClientSummary; detail: ClientDetail; switchView: (v: 'list' | 'client') => void }

// Шапка карточки клиента: круглая «←», имя, встреча (она же кнопка редактора под строкой), «+ Заметка» и «⋯»
// (задание, приглашение, редкие действия, переименовать, удалить); ниже вкладки.
export function ClientHeader({ selectedClient, detail, switchView }: Props) {
  const {
    renamingAlias, setRenamingAlias, aliasInput, setAliasInput, aliasSaving, aliasError,
    deleteClient, requestDeleteClient, cancelDeleteClient, confirmingDelete, deleteLoading, deleteError, saveAlias,
  } = detail;
  const removeCopy = removeClientConfirmCopy(selectedClient);
  const aliasInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (renamingAlias) aliasInputRef.current?.focus(); }, [renamingAlias]);
  const displayName = clientDisplayName(selectedClient);
  const [editorFor, setEditorFor] = useState<UserId | null>(null); // раскрыт у этого клиента: смена клиента сворачивает
  const editing = editorFor === selectedClient.urlCode;
  const [inviteFor, setInviteFor] = useState<UserId | null>(null); // приглашение раскрыто из «⋯»
  const inviting = inviteFor === selectedClient.urlCode;
  const [memoOpen, openMemo] = useMemoOpen(selectedClient, detail);
  const sharing = useScreenShare(); // при показе заметку «О клиенте» не раскрывают
  const startRename = () => { setRenamingAlias(true); setAliasInput(selectedClient.clientAlias ?? selectedClient.name ?? ''); };

  return (
    <div className="tk-head">
      <div className="tk-head-row">
        <button type="button" className="tk-back" aria-label="Все клиенты" onClick={() => switchView('list')}>←</button>
        <div className="tk-ident">
          {renamingAlias ? (
            <div className="tk-alias-form">
              <input ref={aliasInputRef} className="tk-alias-input" value={aliasInput} onChange={e => setAliasInput(e.target.value)}
                maxLength={CLIENT_NAME_MAX}
                onKeyDown={e => { if (e.key === 'Enter') void saveAlias(); /* сбой ловит сам: aliasError у поля */ if (e.key === 'Escape') setRenamingAlias(false); }} />
              <button className="ds-btn ds-btn--sm" onClick={saveAlias} disabled={aliasSaving}>{aliasSaving ? '…' : 'OK'}</button>
              <button className="ds-btn ds-btn--icon" onClick={() => setRenamingAlias(false)} aria-label="Отменить">✕</button>
              {aliasError && <span className="tk-error">{aliasError}</span>}
            </div>
          ) : (
            <h1 className={clientNameClass(displayName)}>{displayName}</h1>
          )}
          <ClientHeaderMeeting client={selectedClient} detail={detail} editing={editing} onEdit={() => setEditorFor(selectedClient.urlCode)} />
        </div>
        <div className="tk-actions">
          <button type="button" className="ds-btn tk-note" onClick={() => detail.setClientTab('sessions')}>+ Заметка</button>
          <div className="tk-more">
            <RenameDeleteMenu label="Действия с карточкой" deleteLabel="Удалить клиента" onRename={startRename} onDelete={requestDeleteClient} deleteBusy={deleteLoading}
              extraItems={clientMenuItems(selectedClient, detail, { open: memoOpen || sharing, openMemo }, () => setInviteFor(selectedClient.urlCode))} />
          </div>
        </div>
      </div>
      {editing && <ClientMeetingEditor client={selectedClient} detail={detail} onDone={() => setEditorFor(null)} />}
      {inviting && (
        <div className="tk-invite">
          <OfflineInviteCard selectedClient={selectedClient} />
          <button type="button" className="ds-link tk-meet-done" onClick={() => setInviteFor(null)}>Готово</button>
        </div>
      )}
      <ClientTabs detail={detail} />
      {deleteError && <div className="tk-error" role="alert">{deleteError}</div>}
      {confirmingDelete && (
        <HistoryConfirmDialog title={removeCopy.title} message={removeCopy.message} confirmLabel="Удалить" onConfirm={deleteClient} onCancel={cancelDeleteClient} />
      )}
    </div>
  );
}
