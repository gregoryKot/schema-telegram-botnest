import { analyticsApi } from './analyticsApi';
import { crawlersView, filesWord, restLabel } from './crawlersView';
import { BotRow } from './CrawlerBotRow';
import { useAdminData } from './useAdminData';
import { CardsSkeleton, EmptyNote, ErrorRetry } from './ui';
import { Fold, Section } from './SearchParts';
import { faint } from './searchStyles';

const list = { listStyle: 'none', margin: 0, padding: 0 } as const;

/** Роботы за неделю: фраза-итог, четыре самых читающих; остальное и служебные файлы — под свёрткой. */
export function CrawlersCard({ adminKey }: { adminKey: string }) {
  const { data, error, loading, retry } = useAdminData(() => analyticsApi.crawlers(adminKey), [adminKey]);
  if (error) return <ErrorRetry message={error} onRetry={retry} />;
  if (loading || !data) return <CardsSkeleton count={1} height={240} />;
  const v = crawlersView(data);
  const title = `Роботы за ${data.days} дней`;
  if (v.rows.length === 0) {
    return <Section title={title}><EmptyNote>За {data.days} дней ни один робот не заходил. Счёт пишется раз в час.</EmptyNote></Section>;
  }
  const hasFold = v.rest.length > 0 || v.files > 0 || v.minor.length > 0;
  return (
    <Section title={title}>
      <p style={{ margin: '0 0 6px', font: 'var(--type-text)', color: 'var(--text)', maxWidth: '62ch' }}>{v.summary}</p>
      <ul style={list}>{v.top.map((r) => <BotRow key={r.bot} r={r} />)}</ul>
      {v.hiddenAlarms.map((r) => (
        <p key={r.bot} style={{ font: 'var(--type-caption)', color: 'var(--accent-red)', margin: '8px 0 0' }}>{r.name}: {r.alarmText}</p>
      ))}
      {hasFold && (
        <Fold label={v.rest.length > 0 ? restLabel(v.rest.length) : 'Служебные файлы и ошибки'}>
          {v.rest.length > 0 && <ul style={list}>{v.rest.map((r) => <BotRow key={r.bot} r={r} />)}</ul>}
          <p style={{ ...faint, margin: '10px 0 0', maxWidth: '65ch' }}>
            Страница — то, что читает человек: главная, статьи, тесты. К каждой робот, как браузер, догружает картинки, стили и код,
            поэтому файлов в разы больше — это норма. Всего догрузили {filesWord(v.files)}.
          </p>
          {v.minor.length > 0 && (
            <p style={{ ...faint, margin: '8px 0 0' }}>Не найдено и переадресовано: {v.minor.map((m) => `${m.name} — ${m.text}`).join('; ')}.</p>
          )}
          <p style={{ ...faint, margin: '8px 0 0' }}>Робот узнаётся по подписи в запросе, её можно подделать. Счёт пишется раз в час.</p>
        </Fold>
      )}
    </Section>
  );
}
