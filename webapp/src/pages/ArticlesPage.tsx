import type { ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { PRACTICE_BOOKING_URL } from './landing/constants';
import { ARTICLE_BOOK, ARTICLE_FAILED, LIST_BOOK, LIST_FAILED, LIST_LEDE, useArticle, useArticleList } from './articleData';
import { ArticleBody } from './ArticleBody';
import { Btn } from '../components/landing-kit';
import { ArticleCover } from '../components/art/ArticleCover';
import { ArticleCard } from './landing/ArticleCard';
import { ArticleGridSkeleton, ArticleSkeleton } from './ArticleSkeletons';
import { backLink } from '../legal/legalStyles';
import { formatDateString, utcCalendarDay } from '../../../shared/src/utils/calendarDate';
import '../styles/article-card.css';
import '../styles/article-body.css';
// Шапки и лист записи — бумажные примитивы (pp-block, ds-eyebrow, ds-h1), раскладка — styles/article-card.css.

/** Лист записи под списком и под статьёй: блок между линиями — главное действие страницы. */
function BookCta({ label, text, more = false }: { label: string; text: string; more?: boolean }) {
  return (
    <section className="pp-block art-cta">
      <div className="ds-eyebrow">{label}</div>
      <p className="art-text">{text}</p>
      <div className="art-cta-actions">
        <Btn href={PRACTICE_BOOKING_URL} newTab={false}>Записаться →</Btn>
        {more && <Btn variant="ghost" href="/articles">Читать ещё</Btn>}
      </div>
    </section>
  );
}

// ─── Article list page ────────────────────────────────────────────────────────
export function ArticlesListPage() {
  const { data: articles, reload, failed } = useArticleList();

  return (
    <div className="art-root">
      <div className="art-page">
        <a href="/" style={backLink}>← На главную</a>
        <header className="pp-block pp-block--head art-head">
          <div className="ds-eyebrow">Статьи</div>
          <h1 className="ds-h1">Схема-терапия:<br /><i>читайте и разбирайтесь</i></h1>
          <p className="art-text">{LIST_LEDE}</p>
        </header>

        {failed ? (
          <div role="alert" className="art-alert">
            <p className="art-text">{LIST_FAILED}</p>
            <Btn onClick={() => { void reload(); }}>Попробовать ещё раз</Btn>
          </div>
        ) : articles === null ? <ArticleGridSkeleton /> : (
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
      <div className="art-page art-page--read">
        <a href="/articles" style={backLink}>← Все статьи</a>
        {children}
      </div>
    </div>
  );
}

export function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: article, reload, failed } = useArticle(slug);

  if (failed) {
    return (
      <div className="art-root art-center">
        <div role="alert" className="art-alert">
          <p className="art-text">{ARTICLE_FAILED}</p>
          <Btn onClick={() => { void reload(); }}>Попробовать ещё раз</Btn>
        </div>
      </div>
    );
  }

  if (article === undefined) return <ReadFrame><ArticleSkeleton /></ReadFrame>;

  if (!article) {
    return (
      <div className="art-root art-center">
        <div className="art-alert">
          <p className="art-404">404</p>
          <a href="/articles" className="u-accent">← К статьям</a>
        </div>
      </div>
    );
  }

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
      </header>

      <ArticleCover slug={article.slug} className="ac-cover ac-cover--hero" />

      <ArticleBody article={article} className="article-content" />

      <BookCta {...ARTICLE_BOOK} more />
    </ReadFrame>
  );
}
