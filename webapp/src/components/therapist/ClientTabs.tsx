import type { ClientDetail } from './clientSheetTypes';
import { pickTopTab, topTabList, topTabOf } from './clientTabModel';
import { LineTabs } from '../LineTabs';
import { ClientCaseTabs } from './ClientCaseTabs';

/** Вкладки карточки клиента на общих LineTabs (лента, клавиатура). */
export function ClientTabs({ detail }: { detail: ClientDetail }) {
  const top = topTabOf(detail.clientTab);
  return (
    <>
      <LineTabs tabs={topTabList(detail)} value={top} onPick={id => pickTopTab(id, top, detail.setClientTab)} label="Разделы карточки" look="scroll" className="tk-tabs" />
      {top === 'case' && <ClientCaseTabs detail={detail} />}
    </>
  );
}
