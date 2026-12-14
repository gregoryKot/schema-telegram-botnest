import type { AdminSearchEngines } from '../../../../../shared/src/analytics/searchEngines';
import { probeRows, probeTime } from './searchEnginesView';

// Подключения к поисковикам: сбой — плашкой, остальное — одной тихой строкой.

const DATIVE: Record<string, string> = { 'yandex-webmaster': 'Яндексу', 'google-search-console': 'Google', 'bing-webmaster': 'Bing', indexNow: 'IndexNow' };
const listWords = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} и ${xs[xs.length - 1]}` : xs[0] ?? '');

export interface ConnectionsView { fails: { label: string; detail: string }[]; line: string }

/** Подключения: сбой — плашкой, остальное — одной тихой строкой. */
export function connectionsView(data: AdminSearchEngines): ConnectionsView {
  const ORDER = ['yandex-webmaster', 'google-search-console', 'bing-webmaster', 'indexNow'];
  const rows = [...probeRows(data)].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  const fails = rows.filter((r) => r.state === 'fail').map((r) => ({ label: r.label, detail: r.detail }));
  const ok = rows.filter((r) => r.state === 'ok').map((r) => DATIVE[r.id]);
  const idle = rows.filter((r) => r.state === 'none').map((r) => r.label);
  const parts: string[] = [];
  const when = data.probesRanAt !== null && (ok.length > 0 || idle.length > 0) ? `проверено в ${probeTime(data.probesRanAt)}` : '';
  if (ok.length) parts.push(`Подключения к ${listWords(ok)} работают`);
  if (idle.length) parts.push(`${listWords(idle)}: ещё не проверялось`);
  return { fails, line: [parts.join('. '), when, 'данные обновляются раз в сутки'].filter(Boolean).join(' · ') };
}
