// Статьи визитки в виде «Табличка на двери»: оболочку (шапка, футер, токены) даёт PlaqueShell. Данные и санитайз — pages/articleData.ts,
// общие с продуктовыми страницами; обложек-сцен здесь нет, диаграмма статьи остаётся. Вид — styles/plaque-pages.css (.pq-art, .pq-prose).
import { Link, useParams } from 'react-router-dom';
import type { ArticleSummary } from '../../api';
import { Skeleton, SkeletonLines } from '../../components/Skeleton';
import { practiceBookingHref } from '../../utils/practiceBooking';
import { formatDateString, utcCalendarDay } from '../../../../shared/src/utils/calendarDate';
import { glue } from '../../../../shared/src/utils/typo';
import { ARTICLE_BOOK, ARTICLE_FAILED, LIST_BOOK, LIST_FAILED, LIST_LEDE, useArticle, useArticleList } from '../articleData';
import { ArticleBody } from '../ArticleBody';
import '../../styles/article-body.css'; // схемы .dg-* внутри текста статьи

function Outro({ heading, text, more = false }: { heading: string; text: string; more?: boolean }) {
  return (
    <div className="pq-outro">
      <h2>{heading}</h2>
      <p>{text}</p>
      <div className="pq-cta">
        <a className="pq-btn" href={practiceBookingHref()}>Записаться →</a>
        {more && <Link className="pq-link" to="/articles">Читать ещё</Link>}
      </div>
    </div>
  );
}

function FailedBox({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <div role="alert" className="pq-alert">
      <p>{text}</p>
      <button type="button" className="pq-btn" onClick={onRetry}>Попробовать ещё раз</button>
    </div>
  );
}

/** Слово с дефисом («схема-терапия») в заголовке не рвётся на переносе: U+2011 есть не в каждом шрифте, поэтому — nowrap. */
const noBreakHyphens = (text: string) =>
  text.split(/(\S+-\S+)/).map((part, i) => (i % 2 ? <span key={i} className="pq-nobr">{part}</span> : part));

const dayOf = (a: ArticleSummary, year: boolean) => formatDateString(utcCalendarDay(a.date), { day: 'numeric', month: 'long', ...(year ? { year: 'numeric' } : {}) });

function ListSkeleton() {
  return (
    <div className="pq-rows" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((k) => (
        <div key={k} className="pq-row pq-art">
          <div className="pq-art-meta"><Skeleton width={110} height={14} radius={0} /></div>
          <div className="pq-art-body">
            <SkeletonLines widths={['80%', '48%']} height={20} gap={8} />
            <SkeletonLines widths={['96%', '64%']} height={14} gap={8} />
          </div>
        </div>
      ))}
    </div>
  );
}

function ArticleSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton width={200} height={14} radius={0} />
      <div className="pq-skel-head"><SkeletonLines widths={['92%', '60%']} height={34} gap={12} /></div>
      <SkeletonLines widths={['96%', '58%']} height={16} gap={10} />
      <div className="pq-rule pq-skel-rule" />
      <SkeletonLines widths={['100%', '97%', '99%', '100%', '64%']} height={16} gap={14} />
    </div>
  );
}

export function PlaqueArticlesList() {
  const { data: articles, reload, failed } = useArticleList();
  return (
    <main>
      <p className="pq-note">Статьи</p>
      <h1 className="pq-h1">Схема-терапия:<br />читайте и разбирайтесь<span className="pq-dot">.</span></h1>
      <p className="pq-lead">{LIST_LEDE}</p>

      {failed ? <FailedBox text={LIST_FAILED} onRetry={() => { void reload(); }} /> : articles === null ? <ListSkeleton /> : (
        <div className="pq-rows">
          {articles.map((a) => (
            <Link key={a.slug} className="pq-row pq-art" to={`/articles/${a.slug}`}>
              <span className="pq-art-meta">{dayOf(a, true)}<br />{a.readMin} мин</span>
              <span className="pq-art-body">
                <h2>{glue(a.title)}</h2>
                <p>{glue(a.description)}</p>
              </span>
            </Link>
          ))}
        </div>
      )}

      <Outro heading={LIST_BOOK.label} text={LIST_BOOK.text} />
    </main>
  );
}

export function PlaqueArticle() {
  const { slug } = useParams<{ slug: string }>();
  const { data: article, reload, failed } = useArticle(slug);

  if (failed) return <main><FailedBox text={ARTICLE_FAILED} onRetry={() => { void reload(); }} /></main>;
  if (article === null) {
    return (
      <main>
        <h1 className="pq-h1">404<span className="pq-dot">.</span></h1>
        <Link className="pq-link" to="/articles">← К статьям</Link>
      </main>
    );
  }
  return (
    <main>
      <Link className="pq-link pq-back" to="/articles">← Все статьи</Link>
      {article === undefined ? <ArticleSkeleton /> : (
        <>
          <p className="pq-note">
            {dayOf(article, true)} · {article.readMin} минут чтения
          </p>
          <h1 className="pq-h1 pq-h1--article">{noBreakHyphens(article.title)}</h1>
          <p className="pq-lead pq-lead--article">{glue(article.description)}</p>
          <div className="pq-rule" />
          <ArticleBody article={article} className="article-content pq-prose" />
          <Outro heading={ARTICLE_BOOK.label} text={ARTICLE_BOOK.text} more />
        </>
      )}
    </main>
  );
}
