import { isVirtualClient } from '../../../../../shared/src/therapy/clientSheetHelpers';
import type { ClientDetail } from '../clientSheetTypes';
import { useConceptShare } from './useConceptShare';

export type ConceptShare = ReturnType<typeof useConceptShare>;

/** Показ схемы случая клиенту по выбранному клиенту; офлайн-клиенту (без аккаунта) показывать некому — null. */
export function useClientConceptShare(detail: ClientDetail): ConceptShare | null {
  const client = detail.selectedClient;
  const share = useConceptShare(client?.telegramId, detail.concept?.sharedWithClientAt);
  return !client || isVirtualClient(client) ? null : share;
}
