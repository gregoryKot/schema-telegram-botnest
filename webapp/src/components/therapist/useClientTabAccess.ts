import { useLayoutEffect } from 'react';
import type { TherapyClientSummary } from '../../api';
import type { ClientTab } from './clientSheetTypes';
import { clientTabAccess, resolveClientTab, type AccessSource } from './clientTabModel';

export type AccessDetail = AccessSource & {
  selectedClient: TherapyClientSummary | null; clientTab: ClientTab; setClientTab: (t: ClientTab) => void;
  tabLoading?: boolean; loadFailed?: boolean;
};

/** Раздела, которого у клиента нет (тест и записи без аккаунта и без данных), не открываем; до загрузки не судим. */
export function useClientTabAccess(onCard: boolean, detail: AccessDetail): (tab: ClientTab) => ClientTab {
  const allowed = (tab: ClientTab) => (detail.tabLoading || detail.loadFailed ? tab : resolveClientTab(tab, clientTabAccess(detail)));
  useLayoutEffect(() => {
    if (!onCard) return;
    const to = allowed(detail.clientTab);
    if (to !== detail.clientTab) detail.setClientTab(to);
  }, [onCard, detail.clientTab, detail.tabLoading, detail.loadFailed]); // eslint-disable-line react-hooks/exhaustive-deps -- detail новый на каждом рендере
  return allowed;
}
