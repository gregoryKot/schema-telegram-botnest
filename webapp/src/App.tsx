import { createBrowserRouter, RouterProvider, Navigate, Outlet } from 'react-router-dom';
import { lazy, Suspense, type ComponentType } from 'react';
import { applyPersonalSiteChrome } from './utils/domainChrome';
import { savedTheme } from './utils/theme';
import { resolvePersonalSite } from './utils/personalSite';
import { MetrikaTracker } from './components/MetrikaTracker';
import { AuthProvider } from './auth/AuthProvider';
import { TokenBridge } from './auth/TokenBridge';
import { AccountPage } from './pages/AccountPage';
import { AppShell } from './components/AppShell';
import { CookieBanner } from './components/CookieBanner';
import { KeepStateRedirect } from './components/KeepStateRedirect';
import { ScrollLock } from './hooks/ScrollLock';
import { ScrollToTop } from './hooks/ScrollToTop';
import { RouteErrorScreen } from './components/RouteErrorScreen';
import { PlaqueShell } from './pages/landing/PlaqueShell';
import { RequireAuth } from './components/RequireAuth';
import { LandingPage } from './pages/LandingPage';
import { ProductLandingPage } from './pages/ProductLandingPage';
import { ArticlesListPage, ArticlePage } from './pages/ArticlesPage'; import { PlaqueArticlesList, PlaqueArticle } from './pages/landing/PlaqueArticles';
import { TestsPage } from './pages/tests/TestsPage';
import { QuizPage } from './pages/tests/QuizPage';
import { ReviewsPage } from './pages/ReviewsPage';
import { LINKS_PAGE_ALIASES } from './pages/links/linksAliases';
import { LoginRoute } from './pages/login/LoginRoute'; // вход и служебные — после прочих: их PaperOutcome (sceneKit) иначе переставляет CSS-чанки (b26)
import { AuthCallback } from './pages/AuthCallback';
import { TwoFactorChallengePage } from './pages/TwoFactorChallengePage'; // не ленивый: ячейки кода общие с /account (главный поток) — иначе auth-login.css уезжает в общий чанк раньше index.css (check-css-link-order)
import { ScreenShareHidden } from './components/appShell/ScreenShareHidden'; import { FindInPage } from './components/findInPage/FindInPage';
const AdminPage = lazy(() => import('./pages/AdminPage').then(m => ({ default: m.AdminPage }))); // lazy: тянет редактор TipTap, главному бандлу он не нужен
// Админка с календарём и деньгами; на «Показе экрана» — заглушка.
const adminElement = <Suspense fallback={null}><ScreenShareHidden stub><AdminPage /></ScreenShareHidden></Suspense>;
import { BookingPaidRoute } from './components/booking/BookingPaidRoute';
const BookingLinkPage = lazy(() => import('./pages/BookingLinkPage').then(m => ({ default: m.BookingLinkPage }))); // не в главном чанке: страница по ссылке
const SubscribePage = lazy(() => import('./pages/SubscribePage').then(m => ({ default: m.SubscribePage }))); // не в главном чанке: редкая страница по ссылке
const ConsentPage = lazy(() => import('./pages/ConsentPage').then(m => ({ default: m.ConsentPage })));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage').then(m => ({ default: m.PrivacyPage }))); // юридические тексты — редкие страницы, ~20 КБ текста
const OfferPage = lazy(() => import('./pages/OfferPage').then(m => ({ default: m.OfferPage })));

// Редкие экраны по ссылке (служебные, /link, объединение, донат, 404) — ленивыми маршрутами, не в главном чанке; вход (/login) остаётся в нём.
const lazyRoute = (load: () => Promise<ComponentType>) => async () => ({ Component: await load() });
const linkRoute = lazyRoute(async () => (await import('./pages/LinkDevicePage')).LinkDevicePage);
const mergeRoute = lazyRoute(async () => (await import('./pages/MergePage')).MergePage);
const donateRoute = lazyRoute(async () => (await import('./pages/DonatePage')).DonatePage);
const linksRoute = lazyRoute(async () => (await import('./pages/links/LinksPage')).LinksPage); // страница ссылок визитки
const linksMovedRoute = lazyRoute(async () => (await import('./pages/links/LinksMovedRedirect')).LinksMovedRedirect);
const notFoundRoute = lazyRoute(async () => (await import('./pages/NotFoundPage')).NotFoundPage);
const authConfirmRoute = lazyRoute(async () => (await import('./pages/AuthConfirmPage')).AuthConfirmPage);
const firstLoginRoute = lazyRoute(async () => (await import('./pages/firstLogin/FirstLoginPage')).FirstLoginPage);
const authErrorRoute = lazyRoute(async () => (await import('./pages/AuthErrorPage')).AuthErrorPage);

if (savedTheme() === 'dark') document.documentElement.setAttribute('data-theme', 'dark'); // saved theme before first render; без try хранилище роняло модуль — белый экран (E10)

// ── Root layout – providers wrapper ───────────────────────────────────────────
function Root({ personal }: { personal: boolean }) {
  return (
    <AuthProvider bootstrapSession={!personal}>
      <TokenBridge />
      <MetrikaTracker />
      <Outlet />
      <CookieBanner />
      <ScrollLock />
      <ScrollToTop /><FindInPage />{/* найденное поиском на открытом листе */}
    </AuthProvider>
  );
}

// ── Router ─────────────────────────────────────────────────────────────────────
const personalRoutes = [
  { path: '/',               element: <LandingPage /> },
  {
    element: <PlaqueShell />,
    children: [
      { path: '/articles', element: <PlaqueArticlesList /> }, { path: '/articles/:slug', element: <PlaqueArticle /> }, // статьи продукта — ArticlesPage (appRoutes)
      { path: '/reviews',        element: <ReviewsPage /> },
      { path: '/book',           element: <Suspense fallback={null}><BookingLinkPage /></Suspense> }, // ссылка для клиентов: расписание сразу
      { path: '/booking/paid',   element: <BookingPaidRoute /> },
      // Ссылка управления записью (BookingSaveBlock/.ics URL:) — тот же компонент,
      // что у /booking/paid: путь переименовывать нельзя, туда редиректит
      // Робокасса, а новая capability-ссылка ведёт на другой путь.
      { path: '/booking/manage', element: <BookingPaidRoute /> },
      { path: '/privacy',        element: <Suspense fallback={null}><PrivacyPage /></Suspense> },
      { path: '/offer',          element: <Suspense fallback={null}><OfferPage /></Suspense> },
      { path: '/booking/consent', lazy: async () => ({ Component: (await import('./pages/BookingConsentPage')).BookingConsentPage }) },
    ],
  },
  { path: '/privet', lazy: linksRoute }, ...LINKS_PAGE_ALIASES.map((path) => ({ path, lazy: linksMovedRoute })), // страница ссылок — свой вид; синонимы → /privet с query и хешем
  // Вне бренда визитки — осознанно: /admin и редиректы — служебный инструмент, одинаковый на обоих доменах.
  { path: '/admin',          element: adminElement },
  { path: '/booking-admin',  element: <Navigate to="/admin" replace /> },
  { path: '/articles-admin', element: <Navigate to="/admin" replace /> },
  // /subscribe и /donate — на .light-lock + styles/auth-pay.css (PR #740):
  // .light-lock сам переопределяет акцент, страницы осознанно продуктовые.
  { path: '/subscribe',      element: <Suspense fallback={null}><SubscribePage /></Suspense> },
  { path: '/donate',         lazy: donateRoute },
  { path: '*',               element: <Navigate to="/" replace /> },
];

const appRoutes = [
  { path: '/',               element: <ProductLandingPage /> },
  { path: '/articles',       element: <ArticlesListPage /> },
  { path: '/articles/:slug', element: <ArticlePage /> },
  // Мини-тесты — публичный лид-магнит, регистрация не нужна.
  { path: '/tests',          element: <TestsPage /> },
  { path: '/tests/:quizId',  element: <QuizPage /> },
  { path: '/subscribe',      element: <Suspense fallback={null}><SubscribePage /></Suspense> },
  { path: '/donate',         lazy: donateRoute },
  // Юрстраницы — на обоих хостах (инцидент 2026-10-22); сверка: sitemap.middleware.spec.ts.
  { path: '/privacy',        element: <PrivacyPage /> },
  { path: '/consent',        element: <ConsentPage /> },
  { path: '/booking/consent', lazy: async () => ({ Component: (await import('./pages/BookingConsentPage')).BookingConsentPage }) },
  { path: '/offer',          element: <OfferPage /> },
  // Admin panel is gated by its own key (not the app login), so it's reachable
  // on the app domain too — otherwise /admin here falls through to the login/app.
  { path: '/admin',          element: adminElement },
  { path: '/booking-admin',  element: <Navigate to="/admin" replace /> },
  { path: '/articles-admin', element: <Navigate to="/admin" replace /> },
  { path: '/login',          element: <LoginRoute /> },
  { path: '/auth/callback',  element: <AuthCallback /> },
  { path: '/auth/confirm',   lazy: authConfirmRoute },
  { path: '/code',           element: <Navigate to="/auth/confirm" replace /> }, // короткий адрес: его набирают с экрана приложения (CabinetLogin)
  { path: '/auth/2fa',       element: <TwoFactorChallengePage /> },
  { path: '/auth/first',     lazy: firstLoginRoute }, // «впервые здесь?» до создания аккаунта
  { path: '/auth/error',     lazy: authErrorRoute },
  { path: '/link',           lazy: linkRoute },
  { path: '/sheet/:id',      lazy: lazyRoute(async () => (await import('./pages/SheetPage')).SheetPage) }, // пустой бланк PDF по ссылке из мессенджера
  { path: '/install',        lazy: async () => ({ Component: (await import('./pages/InstallPage')).InstallPage }) }, // рекламная посадочная: не в главном чанке
  {
    element: <RequireAuth />,
    children: [
      { path: '/account',       element: <ScreenShareHidden stub><AccountPage /></ScreenShareHidden> },
      { path: '/account/merge', lazy: mergeRoute },
      {
        element: <AppShell />,
        children: [
          { path: '/today',             element: null },
          { path: '/diary',             element: null },
          { path: '/more',              element: null },
          { path: '/schemas',           element: null },
          { path: '/profile',           element: null },
          { path: '/practice',          element: null },
          { path: '/help',              element: <KeepStateRedirect to="/practice" /> },
          { path: '/exercises',         element: <KeepStateRedirect to="/practice" /> },
          { path: '/cabinet',           element: null },
          { path: '/cabinet/:clientId', element: null },
          { path: '/cabinet/:clientId/:tab', element: null }, // вкладка карточки (therapist/clientTabRoute)
        ],
      },
    ],
  },
  { path: '*',               lazy: notFoundRoute }, // 404 гостю и вошедшему (b26), а не молча на вход или в «Сегодня»
];
// ── Domain detection + router ────────────────────────────────────────────────
// Домен и роутер считаются при первом рендере, а не при импорте модуля: App.test
// подменяет адрес и рендерит App без пересборки всего графа (docs/open/ci-tests.md).
// Кэш по объекту location: в браузере он один — роутер создаётся один раз (и StrictMode, дважды
// зовущий рендер, второго не создаст); в тесте у каждого подменённого адреса свой объект — свой роутер.
const routers = new WeakMap<Location, ReturnType<typeof createBrowserRouter>>();

function routerFor(loc: Location) {
  const cached = routers.get(loc);
  if (cached) return cached;
  const isPersonalSite = resolvePersonalSite(loc.hostname, loc.search, import.meta.env.DEV); // S15
  if (isPersonalSite) applyPersonalSiteChrome();
  const router = createBrowserRouter([
    {
      element: <Root personal={isPersonalSite} />,
      errorElement: <RouteErrorScreen />,
      children: isPersonalSite ? personalRoutes : appRoutes,
    },
  ]);
  routers.set(loc, router);
  return router;
}

export default function App() {
  return <RouterProvider router={routerFor(window.location)} />;
}
