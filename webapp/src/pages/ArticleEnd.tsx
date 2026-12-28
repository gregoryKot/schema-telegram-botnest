// Конец статьи: сначала — проверить на себе (мини-тесты и приложение), потом запись (BookCta).
import { BookCta } from './ArticleParts';
import { Btn } from '../components/landing-kit';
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
          <Btn variant="ghost" href="/tests" newTab={false}>Мини-тесты →</Btn>
          <Btn variant="ghost" href={entry.href} newTab={false}>{entry.main}</Btn>
        </div>
      </section>
      <BookCta {...ARTICLE_BOOK} more />
    </>
  );
}
