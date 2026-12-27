// Запуск строки общего поиска: событие, «Недавнее», действие; строка, что открывает текст, передаёт запрос листу (FindInPage).
import { api } from '../../api';
import { trackSearchResultOpen } from '../../../../shared/src/share/searchAnalytics';
import { requestFind } from '../findInPage/findRequest';
import type { CmdRow } from './cmdRow';
import { pushRecent } from './paletteRecent';
import { RECENT_GROUP } from './recentRows';

/** Строки, что открывают текст (лист справочника, статью, лист паттерна, упражнение): в нём ищется запрос. */
const FIND_KINDS = new Set<CmdRow['kind']>(['guide', 'article', 'pattern', 'exercise']);

/**
 * Запуск строки: событие с видом строки (не с запросом) и ключ в «Недавнее»; действие — после снятия
 * записи палитры (`close`), у строки со `stay` — сразу, палитра остаётся открытой.
 */
export function runPaletteRow(row: CmdRow | undefined, query: string, close: (then: () => void) => void): void {
  if (!row) return;
  const typed = query.trim() !== '';
  if (typed && FIND_KINDS.has(row.kind)) requestFind(query);
  if (!row.transient) {
    trackSearchResultOpen(api, row.kind, typed, row.group === RECENT_GROUP);
    if (!row.noRecent) pushRecent(row.key);
  }
  if (row.stay) row.action();
  else close(row.action);
}
