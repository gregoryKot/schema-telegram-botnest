import { lazy, Suspense, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { ARTICLE_FAILED, LIST_BOOK, LIST_FAILED, LIST_LEDE, useArticle, useArticleList } from './articleData';
import { ArticleBody } from './ArticleBody';
import { ArticleByline, BookCta } from './ArticleParts';
import { ArticleEnd } from './ArticleEnd';
import { PaperAlert } from '../components/paper/PaperAlert';
import { ArticleCover } from '../components/art/ArticleCover';
import { ArticleCard } from './landing/ArticleCard';
import { ArticleGridSkeleton, ArticleSkeleton } from './ArticleSkeletons';
import { BackLabel } from '../components/NavGlyphs';
import { formatDateString, utcCalendarDay } from '../../../shared/src/utils/calendarDate';
import '../styles/article-card.css';
import '../styles/article-body.css';

const NotFoundPage = lazy(() => import('./NotFoundPage').then((m) => ({ default: m.NotFoundPage })));

export function ArticlesListPage() {
  const { data: articles, reload, failed } = useArticleList();

  return (
    <div className="art-root">
      <div className="ds-sheet-head ds-sheet-head--page art-top"><a href="/" className="ds-back"><BackLabel>На главную</BackLabel></a></div>
      <div className="art-page">
        <header className="pp-block pp-block--head art-head">
          <div className="ds-eyebrow">Статьи</div>
          <h1 className="ds-h1">Схема-терапия:<br /><i>читайте и разбирайтесь</i></h1>
          <p className="art-text">{LIST_LEDE}</p>
        </header>

        {failed ? (
          <PaperAlert title={LIST_FAILED} onRetry={() => { void reload(); }} />
        ) : articles === null ? <ArticleGridSkeleton /> : articles.length === 0 ? <p className="ds-empty">Статей пока нет.</p> : (
          <div className="art-grid">
            {articles.map((a, i) => <ArticleCard key={a.slug} a={a} index={i} titleAs="h2" withYear />)}
          </div>
        )}

        <BookCta {...LIST_BOOK} />
      </div>
    </div>
  );
}

// ─── Single article page ──────────────────────────────────────────────────────
/** Колонка статьи с «← Все статьи» — одна на загрузку и на текст: силуэт стоит там же, где статья. */
function ReadFrame({ children }: { children: ReactNode }) {
  return (
    <div className="art-root">
      <div className="ds-sheet-head ds-sheet-head--page art-top art-top--read"><a href="/articles" className="ds-back"><BackLabel>Все статьи</BackLabel></a></div>
      <div className="art-page art-page--read">
        {children}
      </div>
    </div>
  );
}

export function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: article, reload, failed } = useArticle(slug);

  if (failed) return <ReadFrame><PaperAlert title={ARTICLE_FAILED} onRetry={() => { void reload(); }} /></ReadFrame>;

  if (article === undefined) return <ReadFrame><ArticleSkeleton /></ReadFrame>;

  if (!article) return <Suspense fallback={null}><NotFoundPage title="Такой статьи нет" exit={{ to: '/articles', label: 'К статьям' }} /></Suspense>;

  return (
    <ReadFrame>
      <header className="pp-block pp-block--head art-head">
        <p className="art-meta">
          <span>{formatDateString(utcCalendarDay(article.date), { day: 'numeric', month: 'long', year: 'numeric' })}</span>
          <span aria-hidden="true">·</span>
          <span>{article.readMin} минут чтения</span>
        </p>
        <h1 className="ds-h1">{article.title}</h1>
        <p className="art-text">{article.description}</p>
        <ArticleByline />
      </header>

      <ArticleCover slug={article.slug} className="ac-cover ac-cover--hero" />

      <ArticleBody article={article} className="article-content" />

      <ArticleEnd />
    </ReadFrame>
  );
}
