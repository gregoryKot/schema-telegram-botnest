import { analyticsApi } from './analyticsApi';
import { useAdminData } from './useAdminData';
import { DASH, snapshotTime } from './searchEnginesView';
import { engineRows, indexView, mergeQueries, searchSummary, SITES } from './searchSummaryView';
import { SearchCompare, SearchHero } from './SearchSummary';
import { SearchIndex, SearchQueries } from './SearchBlocks';
import { ConnectionsLine } from './ConnectionsLine';
import { CrawlersCard } from './CrawlersCard';
import { CardsSkeleton, ErrorRetry, Hint } from './ui';

/** «Поиск и роботы»: сводка, сравнение поисковиков, запросы, индекс, роботы, подключения. */
export function SearchEnginesTab({ adminKey }: { adminKey: string }) {
  const { data, error, loading, retry } = useAdminData(() => analyticsApi.searchEngines(adminKey), [adminKey]);
  if (error) return <ErrorRetry message={error} onRetry={retry} />;
  if (loading || !data) return <CardsSkeleton count={4} height={150} />;
  const when = data.snapshot ? `Снимок от ${snapshotTime(data.snapshot.fetchedAt)} (Мск), обновляется раз в сутки.` : `${DASH} снимок появится после ночного обновления.`;
  const { rows, reasons } = engineRows(data);
  const summary = searchSummary(rows);
  const index = indexView(rows);
  return (
    <div>
      <Hint>Как сайты видят Яндекс, Google и Bing и кто из роботов их читает. {when} Показ — сайт увидели в выдаче, клик — по нему перешли.</Hint>
      <SearchHero summary={summary} />
      <SearchCompare rows={rows} summary={summary} reasons={reasons} />
      <SearchQueries main={mergeQueries(data, SITES[0])} other={mergeQueries(data, SITES[1])} />
      <SearchIndex rows={index.rows} alerts={index.alerts} />
      <CrawlersCard adminKey={adminKey} />
      <ConnectionsLine data={data} />
    </div>
  );
}
