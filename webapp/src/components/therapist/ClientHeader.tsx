import { useEffect, useRef } from 'react';
import type { TherapyClientSummary } from '../../api';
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
import { clientNextSession } from './clientHeaderMeta';
import '../../styles/therapist-card.css';

interface Props { selectedClient: TherapyClientSummary; detail: ClientDetail; switchView: (v: 'list' | 'client') => void }

// Шапка карточки клиента (#1840, П3): ссылка назад, eyebrow с ближайшей встречей, имя serif, строка-подпись; справа
// «+ Задание» (залитая), «+ Заметка» (тихая) и «⋯» (переименовать, удалить). На телефоне действия — строкой под именем,
// над вкладками, «⋯» — в углу у «← Все клиенты».
export function ClientHeader({ selectedClient, detail, switchView }: Props) {
  const {
    renamingAlias, setRenamingAlias, aliasInput, setAliasInput, aliasSaving, aliasError,
    deleteClient, requestDeleteClient, cancelDeleteClient, confirmingDelete, deleteLoading, deleteError, saveAlias,
  } = detail;
  const removeCopy = removeClientConfirmCopy(selectedClient);
  const aliasInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (renamingAlias) aliasInputRef.current?.focus(); }, [renamingAlias]);
  const displayName = clientDisplayName(selectedClient);
  const next = clientNextSession(selectedClient);
  const startRename = () => { setRenamingAlias(true); setAliasInput(selectedClient.clientAlias ?? selectedClient.name ?? ''); };

  return (
    <div className="tk-head">
      <button className="ds-back" onClick={() => switchView('list')}>← Все клиенты</button>
      <div className="tk-head-row">
        <div className="tk-ident">
          {next && <div className="ds-eyebrow">Встреча · {next}</div>}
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
            <RenameDeleteMenu label="Действия с карточкой" deleteLabel="Удалить клиента" onRename={startRename} onDelete={requestDeleteClient} deleteBusy={deleteLoading} />
          </div>
        </div>
      </div>
      <ClientTabs detail={detail} />
      {deleteError && <div className="tk-error" role="alert">{deleteError}</div>}
      {confirmingDelete && (
        <HistoryConfirmDialog title={removeCopy.title} message={removeCopy.message} confirmLabel="Удалить" onConfirm={deleteClient} onCancel={cancelDeleteClient} />
      )}
    </div>
  );
}
