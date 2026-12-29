import type { ClientTab } from './clientSheetTypes';

export type { ClientTab };

const FAILED: Partial<Record<ClientTab, string>> = { ysq: 'Тест не загрузился.', client_notes: 'Записи клиента не загрузились.' };

/** Данные карточки не загрузились: сбой ≠ «данных нет», плашка называет открытый раздел (ClientLoadFailed). */
export const clientTabFailed = (tab: ClientTab): string => FAILED[tab] ?? 'Карточка клиента не загрузилась.';
