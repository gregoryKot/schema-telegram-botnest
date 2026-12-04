import type { LandingText } from '../booking/landing-price';
import { seoPageMiddleware } from '../infra/seo-page.middleware';
import { PRACTICE_ALIAS_HOSTS } from '../practice-domain.middleware';
import { quizSeoPage } from './quiz-seo.render';

/** GET /tests и /tests/:id на хосте приложения → index.html с meta и текстом
 *  теста; неизвестный id — дальше со статусом 404 (мягкий 404 для поисковика). */
export function quizSeoMiddleware(
  html: string | null,
  landingText: LandingText,
  aliasHosts: ReadonlySet<string> = PRACTICE_ALIAS_HOSTS,
) {
  return seoPageMiddleware(html, landingText, quizSeoPage, {
    aliasHosts,
    notFound: (path) => path.startsWith('/tests/'),
  });
}
