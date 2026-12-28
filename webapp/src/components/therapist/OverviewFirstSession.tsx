import type { TherapyClientSummary } from '../../api';
import { isVirtualClient } from '../../../../shared/src/therapy/clientSheetHelpers';
import { Sheets } from '../art/PaperArt';
import { ClientEmptyState } from './ClientEmptyState';
import { OverviewInvite } from './OverviewInvite';

/** Новый клиент: общий пустой блок карточки; запрос вводят во вкладке «Концептуализация». */
export function OverviewFirstSession({ selectedClient, onRequest }: { selectedClient: TherapyClientSummary; onRequest: () => void }) {
  return (
    <>
      <ClientEmptyState art={Sheets} title="Первая сессия" text="С чем человек приходит — одной фразой" action="Записать запрос" onAction={onRequest} />
      {isVirtualClient(selectedClient) && <OverviewInvite selectedClient={selectedClient} />}
    </>
  );
}
