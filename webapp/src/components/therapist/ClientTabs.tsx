import type { ClientDetail, ClientTab } from './clientSheetTypes';
import { CLIENT_TAB_LABELS } from './clientTabLabels';
import { LineTabs } from '../LineTabs';

/** Вкладки карточки клиента — общие LineTabs (лента на линии, затухание края, клавиатура); число — тихое и только
 *  когда в данных есть число > 0. */
export function ClientTabs({ detail }: { detail: ClientDetail }) {
  const { clientSchemaNotesData, clientModeNotesData, clientTasks, notesPage, clientData, clientDiary, clientTab, setClientTab } = detail;
  const counts: Partial<Record<ClientTab, number>> = {
    sessions: notesPage.total, tasks: clientTasks.length, ysq: clientData?.ysqHistory?.length ?? 0,
    client_notes: clientSchemaNotesData.length + clientModeNotesData.length + clientDiary.length,
  };
  const tabs = CLIENT_TAB_LABELS.map(([id, label]) => ({ id, label, count: (counts[id] ?? 0) > 0 ? counts[id] : null }));
  return <LineTabs tabs={tabs} value={clientTab} onPick={setClientTab} label="Разделы карточки" look="scroll" className="tk-tabs" />;
}
