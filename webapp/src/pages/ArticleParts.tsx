import { PRACTICE_BOOKING_URL } from './landing/constants';
import { Btn } from '../components/landing-kit';
import { ARTICLE_BYLINE, AUTHOR_URL } from '../../../src/articles/article-author';

/** Лист записи под списком и под статьёй: блок между линиями — главное действие страницы. */
export function BookCta({ label, text, more = false }: { label: string; text: string; more?: boolean }) {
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

/** Строка автора под лидом: тот же текст сервер отдаёт роботу в HTML статьи (src/articles/article-seo.render.ts). */
export function ArticleByline() {
  const b = ARTICLE_BYLINE;
  return <p className="art-byline">{b.lead}<a href={AUTHOR_URL} className="u-accent">{b.name}</a>{b.note}</p>;
}
