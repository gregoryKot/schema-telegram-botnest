import { useTr } from '../../../utils/addressForm';
import { isVirtualClient } from '../../../../../shared/src/therapy/clientSheetHelpers';
import type { ClientDetail } from '../clientSheetTypes';
import { useConceptShare } from './useConceptShare';
import { conceptShareError, conceptShareStatus } from './conceptShareText';

export type ConceptShare = ReturnType<typeof useConceptShare>;

/** Показ схемы случая клиенту по выбранному клиенту; офлайн-клиенту (без аккаунта) показывать некому — null. */
export function useClientConceptShare(detail: ClientDetail): ConceptShare | null {
  const client = detail.selectedClient;
  const share = useConceptShare(client?.telegramId, detail.concept?.sharedWithClientAt);
  return !client || isVirtualClient(client) ? null : share;
}

// Тихая строка под заголовком вкладки: видит ли клиент схему случая. Переключатель — пункт меню «⋯» (ConceptMoreMenu).
export function ConceptShareLine({ share }: { share: ConceptShare | null }) {
  const tr = useTr();
  if (!share) return null;
  return (
    <>
      <p className="tcp-share-line">{conceptShareStatus(share.sharedAt)}</p>
      {share.failed && <div role="alert" className="tcp-status is-err">{conceptShareError(tr)}</div>}
    </>
  );
}
