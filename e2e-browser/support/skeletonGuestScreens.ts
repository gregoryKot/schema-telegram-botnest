// Страницы гостя для автосверки силуэта (skeleton-match.spec.ts): без входа, поля — в skeletonScreens.ts.
import type { SkeletonScreen } from './skeletonScreens';

/** Шапка и вступление стоят сразу, список или форма приходят одним ответом. */
const guest = (
  name: string,
  path: string,
  root: string,
  [api, body]: [string, unknown],
): SkeletonScreen => ({
  name,
  path,
  root,
  shell: (page) => page.locator(root).first().waitFor(),
  setup: (page) =>
    page.route(
      (url) => url.pathname === api,
      (route) => route.fulfill({ json: body }),
    ),
  step: (url) => (url === api ? 2 : 0),
  differs: {},
});

// Тексты обычной длины: на телефоне название и подпись по три-четыре строки.
const ARTICLES = [0, 1, 2, 3].map((i) => ({
  id: i,
  slug: `statya-${i}`,
  title:
    'Типы привязанности и схема-терапия: как ранний опыт влияет на отношения',
  description:
    'Почему в близости одни цепляются, другие отдаляются, и что с этим делает схема-терапия. Разбор по шагам, с примерами из жизни.',
  date: '2026-11-20',
  readMin: 6,
  diagramKey: null,
}));

const QUIZZES = [0, 1, 2].map((i) => ({
  id: `test-${i}`,
  emoji: '',
  title: 'Кто сегодня у руля?',
  teaser: '7 ситуаций — и увидишь, какой режим ведёт твой день',
  intro: 'Пара минут',
  questions: [],
  results: [],
}));

export const GUEST_SKELETON_SCREENS: SkeletonScreen[] = [
  guest('статьи', '/articles', '.art-grid', ['/api/articles', ARTICLES]),
  guest('мини-тесты', '/tests', '.pl2-quiz-list', [
    '/api/quizzes',
    { quizzes: QUIZZES },
  ]),
  guest('подписка', '/subscribe', '.ap-main', [
    '/api/subscription/options',
    {
      enabled: true,
      options: [
        { period: 'month', price: 500 },
        { period: 'year', price: 5000 },
      ],
    },
  ]),
];
