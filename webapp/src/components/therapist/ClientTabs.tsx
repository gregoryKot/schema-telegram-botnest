import type { ClientDetail } from './clientSheetTypes';
import { CASE_TABS, TOP_TABS, clientTabAccess, clientTabCounts, tabCountLabel, topTabOf, type TopTab } from './clientTabModel';
import { LineTabs } from '../LineTabs';

/** Вкладки карточки клиента на общих LineTabs (лента, клавиатура); внутри «Схем и плана» — второй ряд. */
export function ClientTabs({ detail }: { detail: ClientDetail }) {
  const { clientTab, setClientTab } = detail;
  const access = clientTabAccess(detail);
  const counts = clientTabCounts(detail);
  const top = topTabOf(clientTab);
  const tabs = TOP_TABS.filter(([id]) => id !== 'client_notes' || access.notes)
    .map(([id, label]) => ({ id, label, count: tabCountLabel(counts[id]) }));
  const pick = (id: TopTab) => { if (id !== 'case') setClientTab(id); else if (top !== 'case') setClientTab('concept'); };
  return (
    <>
      <LineTabs tabs={tabs} value={top} onPick={pick} label="Разделы карточки" look="scroll" className="tk-tabs" />
      {top === 'case' && (
        <LineTabs tabs={CASE_TABS.filter(([id]) => id !== 'ysq' || access.test).map(([id, label]) => ({ id, label }))}
          value={clientTab} onPick={setClientTab} label="Схемы и план" look="scroll" className="tk-subtabs" />
      )}
    </>
  );
}
