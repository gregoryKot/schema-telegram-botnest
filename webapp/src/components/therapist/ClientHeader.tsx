import { useEffect, useRef, useState } from 'react';
import type { TherapyClientSummary, UserId } from '../../api';
import { ClientHeaderBadges } from './ClientHeaderBadges';
import { RenameDeleteMenu } from '../RenameDeleteMenu';
import { ClientQuickActions } from './ClientQuickActions';
import { ClientTabs } from './ClientTabs';
import { clientDisplayName } from '../../../../shared/src/therapy/clientInitials';
import type { ClientDetail } from './clientSheetTypes';
import { HistoryConfirmDialog } from '../HistoryConfirmDialog';
import { CLIENT_NAME_MAX } from '../../../../shared/src/limits/textLimits';
import { removeClientConfirmCopy } from '../../../../shared/src/therapy/removeClientConfirm';
import { clientNameClass } from './clientNameFit';
import { ClientHeaderMeeting, ClientMeetingEditor } from './ClientHeaderMeeting';
import { clientMenuItems } from './clientHeaderMenu';
import { useMemoOpen } from './clientMemoOpen';
import { useScreenShare } from '../appShell/screenShareMode';
import '../../styles/therapist-card.css';

interface Props { selectedClient: TherapyClientSummary; detail: ClientDetail; switchView: (v: 'list' | 'client') => void }

// Шапка карточки клиента (#1840, П3): ссылка назад, eyebrow «Встреча · дата · через сколько» со ссылкой «Изменить» (под
// строкой раскрывается редактор), имя serif, подпись (в т. ч. дни встреч); справа «+ Заметка» (залитая), «+ Задание» и «⋯»
// (редкие действия, переименовать, удалить). На телефоне действия — строкой под именем, «⋯» — в углу у «← Все клиенты».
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
  const [memoOpen, openMemo] = useMemoOpen(selectedClient, detail);
  const sharing = useScreenShare(); // показ экрана: заметки на «Обзоре» нет, добавлять некуда
  const startRename = () => { setRenamingAlias(true); setAliasInput(selectedClient.clientAlias ?? selectedClient.name ?? ''); };

  return (
    <div className="tk-head">
      <button className="ds-back" onClick={() => switchView('list')}>← Все клиенты</button>
      <div className="tk-head-row">
        <div className="tk-ident">
          <ClientHeaderMeeting client={selectedClient} detail={detail} editing={editing} onEdit={() => setEditorFor(selectedClient.urlCode)} />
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
          <ClientHeaderBadges client={selectedClient} />
        </div>
        <div className="tk-actions">
          <ClientQuickActions detail={detail} />
          <div className="tk-more">
            <RenameDeleteMenu label="Действия с карточкой" deleteLabel="Удалить клиента" onRename={startRename} onDelete={requestDeleteClient} deleteBusy={deleteLoading}
              extraItems={clientMenuItems(selectedClient, detail, { open: memoOpen || sharing, openMemo })} />
          </div>
        </div>
      </div>
      {editing && <ClientMeetingEditor client={selectedClient} detail={detail} onDone={() => setEditorFor(null)} />}
      <ClientTabs detail={detail} />
      {deleteError && <div className="tk-error" role="alert">{deleteError}</div>}
      {confirmingDelete && (
        <HistoryConfirmDialog title={removeCopy.title} message={removeCopy.message} confirmLabel="Удалить" onConfirm={deleteClient} onCancel={cancelDeleteClient} />
      )}
    </div>
  );
}
