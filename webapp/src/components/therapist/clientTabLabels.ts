// Полные названия разделов карточки клиента для общего поиска (commandPalette/clientTabRows.ts);
// полоса вкладок — clientTabModel.ts, слаги в адресе — clientTabRoute.ts.
import type { ClientTab } from './clientSheetTypes';

export const CLIENT_TAB_LABELS: [ClientTab, string][] = [
  ['overview', 'Обзор'],
  ['concept', 'Концептуализация'],
  ['plan', 'План работы'],
  ['mode_map', 'Графические карты'],
  ['sessions', 'Сессии'],
  ['tasks', 'Задания'],
  ['ysq', 'Тест на схемы'],
  ['client_notes', 'Записи клиента'],
];
