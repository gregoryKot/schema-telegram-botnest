// Заметка «О клиенте» в общем поиске: ищется только в памяти, по `memo` из списка клиентов (api.getTherapyClients).
import { highlightRanges } from '../../../../shared/src/search/highlight';
import { ROW_SCORE, rowScore } from '../../../../shared/src/search/rankRows';
import { snippetAround } from '../../../../shared/src/search/snippet';

/** Кусок заметки вокруг совпадения, когда клиент нашёлся по заметке, а не по имени. */
export function memoSnippet(name: string, memo: string | null | undefined, query: string): string | null {
  const text = memo?.replace(/\s+/g, ' ').trim();
  if (!text || query.trim() === '' || rowScore(name, '', query) > ROW_SCORE.none) return null;
  const [first] = highlightRanges(text, query);
  return first ? snippetAround(text, first) : null;
}
