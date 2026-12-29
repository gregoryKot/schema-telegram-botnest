// Конец статьи: сначала — проверить на себе (мини-тесты и приложение), потом запись (BookCta).
import { BookCta } from './ArticleParts';
import { ARTICLE_BOOK } from './articleData';
import { useAppEntry } from './tests/appEntry';

export function ArticleEnd() {
  const entry = useAppEntry();
  return (
    <>
      <section className="pp-block art-cta">
        <div className="ds-eyebrow">Проверить на себе</div>
        <p className="art-text">Мини-тесты — без регистрации. В приложении — трекер потребностей, дневники и большой тест схем.</p>
        <div className="art-cta-actions">
          <a className="ds-btn ds-btn--secondary art-btn" href="/tests">Мини-тесты →</a>
          <a className="ds-btn ds-btn--secondary art-btn" href={entry.href}>{entry.main}</a>
        </div>
      </section>
      <BookCta {...ARTICLE_BOOK} more />
    </>
  );
}
