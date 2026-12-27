// Синхронизация вкладок кабинета с адресом (вкладки — therapist/clientTabRoute).
// Вынесено из TherapistClientSheet (правило №10).
//
// Смена вкладки карточки пишет адрес через replace с прежним state: запись
// истории на каждую вкладку увела бы «← Все клиенты» (navigate(-1) при
// state.fromList, appShell/navigation) на прошлую вкладку вместо списка.
// Вкладки списка («Клиенты» / «Задания») — обычный переход: это смена раздела.
import { useEffect, useLayoutEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { TherapyClientSummary } from '../../api';
import { clientRef, matchesClientRef } from '../../../../shared/src/utils/clientRef';
import type { ClientTab } from './clientSheetTypes';
import { clientCardPath, clientTabFromPath, LEGACY_TASKS_PATH } from './clientTabRoute';
import { clientTabAccess, resolveClientTab, type AccessSource } from './clientTabModel';

interface Params {
  view: 'list' | 'client';
  openClientRef?: string | null;
  detail: AccessSource & { selectedClient: TherapyClientSummary | null; clientTab: ClientTab; setClientTab: (t: ClientTab) => void; tabLoading?: boolean; loadFailed?: boolean };
}

export function useClientTabRoute({ view, openClientRef, detail }: Params) {
  const { pathname, state } = useLocation();
  const navigate = useNavigate();
  const routeTab = clientTabFromPath(pathname);
  const { selectedClient, clientTab } = detail;
  // Открыта карточка именно того клиента, что в адресе (не прежний, не без адреса в тестах).
  const onCard = view === 'client' && selectedClient != null && matchesClientRef(selectedClient, openClientRef);

  // Раздела, которого у клиента нет (тест и записи без аккаунта и без данных), не открываем; до загрузки не судим.
  useLayoutEffect(() => {
    if (!onCard || detail.tabLoading || detail.loadFailed) return;
    const to = resolveClientTab(clientTab, clientTabAccess(detail));
    if (to !== clientTab) detail.setClientTab(to);
  }, [onCard, clientTab, detail.tabLoading, detail.loadFailed]); // eslint-disable-line react-hooks/exhaustive-deps -- detail новый на каждом рендере

  // Адрес сменил вкладку у открытой карточки (ссылка в сайдбаре, «Назад»).
  useEffect(() => {
    if (!onCard) return;
    const tab = routeTab ?? 'overview';
    detail.setClientTab(detail.tabLoading || detail.loadFailed ? tab : resolveClientTab(tab, clientTabAccess(detail)));
  }, [routeTab]); // eslint-disable-line react-hooks/exhaustive-deps

  // Вкладку сменили в карточке (или карточку открыли) — адрес за ней, без новой записи.
  useEffect(() => {
    if (!onCard) return;
    const to = clientCardPath(clientRef(selectedClient), clientTab);
    if (to !== pathname) navigate({ pathname: to }, { replace: true, state });
    // onCard — в зависимостях: карточку открывают и сразу на вкладке (палитра → «Задания»), а
    // адрес /cabinet/<код> приходит следующим рендером — без него вкладка из адреса терялась.
  }, [clientTab, selectedClient, onCard]); // eslint-disable-line react-hooks/exhaustive-deps

  // Доски «Задания» больше нет: её адрес из старых закладок и уведомлений ведёт на список клиентов.
  useEffect(() => {
    if (pathname === LEGACY_TASKS_PATH) navigate('/cabinet', { replace: true });
  }, [pathname, navigate]);
  return { routeTab };
}
