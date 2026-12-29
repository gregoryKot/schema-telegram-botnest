// Силуэты разделов кабинета по форме экрана (правило «скелетон по форме контента»): одни на первую
// загрузку оболочки (AppShellSkeleton) и на загрузку раздела (Suspense в AppSections) — экран не
// прыгает дважды. «Сегодня» клиента — из тех же классов, что HomeTiles (блок трекера с его знаком
// без данных, два листа бумаги), высоты строк — по шапке и трекеру экрана (shell-skeletons.css, сверка
// наложением снимков: допуск 8px); «Ещё» — заголовок, лист и строки со знаком; терапевт — «Сегодня»
// (шапка и тело экрана TodaySkeletonBody: плитки сессий и группы плиток клиентов) и
// карточка клиента (шапка, вкладки и тело вкладки из адреса). TherapistTodaySkeleton и ClientCardSkeleton
// берут и сами экраны терапевта (b29, b30). Стили — styles/shell-skeletons.css: CSS экрана к силуэту ещё не приехал.
import { hueStyle } from '../lib/tone';
import { Strokes } from './art/PaperArt';
import { Skeleton, ScreenSkeleton } from './Skeleton';
import { DiaryFeedSkeleton } from '../sections/diary/DiaryFeedSkeleton';
import { PracticeSkeleton } from '../sections/practice/PracticeSkeleton';
import { SessionsLineSkeleton, TodaySkeletonBody } from './therapist/TodaySkeletonBody';
import { ClientsSkeleton } from './therapist/ClientsSkeleton';
import { Ghost } from './therapist/Ghost';
import { formatGreetingDate } from '../sections/today/greetingDate';
import { GuidePageSkeleton } from '../sections/guide/GuideReferenceSkeleton';
import { CardHeadSkeleton } from './therapist/CardSkeleton';
import { ClientTabSkeleton } from './therapist/ClientTabSkeleton';
import { MobileNav } from './appShell/MobileNav';
import { clientTabFromPath } from './therapist/clientTabRoute';
import type { ClientTab } from './therapist/clientSheetTypes';
import '../styles/shell-skeletons.css';
/** Знак трекера без данных: пять пустых мест, как у неоценённого дня (.pp-strokes-values). */
const EMPTY_DAY = [null, null, null, null, null];

function Head({ title = '60%' }: { title?: string }) {
  return <div className="sks-head"><Skeleton width={150} height={12} /><Skeleton width={title} height={36} radius="var(--r-8)" /></div>;
}
/** Строка текста высотой строки экрана (sks-line--*): плашки по числу строк, лишние прячет CSS. */
function Line({ kind, bars, h }: { kind: string; bars: (number | string)[]; h: number }) {
  return <span className={`sks-line sks-line--${kind}`}>{bars.map((w, i) => <Skeleton key={i} width={w} height={h} radius={h > 16 ? 8 : 6} />)}</span>;
}
/** Строки списка со знаком слева (лента, «Ещё», клиенты). */
function Rows({ n }: { n: number }) {
  return (
    <div className="sks-rows">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="sks-row">
          <Skeleton width={44} height={24} radius="var(--r-8)" />
          <div className="sks-col"><Skeleton width={`${62 - (i % 3) * 12}%`} height={14} /><Skeleton width="78%" height={11} /></div>
        </div>
      ))}
    </div>
  );
}
export function ClientTodaySkeleton() {
  return (
    <div className="ds-page sks-page sks-today" data-testid="today-skeleton">
      <div className="sks-head sks-head--today"><Line kind="top" bars={[150]} h={12} /><Line kind="h1" bars={['60%']} h={36} /></div>
      <div className="sks-today-home">
        <div className="pp-block sks-paper sks-today-main" style={hueStyle(70)}>
          <div className="pp-hero">
            <div className="sks-col">
              <Line kind="label" bars={[56]} h={11} />
              <Line kind="title" bars={['82%', '56%']} h={26} />
              <Line kind="text" bars={['92%', '48%']} h={13} />
              <Line kind="meta" bars={['44%']} h={12} />
            </div>
            <span className="sks-strokes"><Strokes size="hero" values={EMPTY_DAY} /></span>
          </div>
          <Skeleton height={48} radius="var(--r-16)" />
        </div>
        <div className="pp-squares">
          {[135, 45].map(h => (
            <div key={h} className="pp-paper sks-paper pp-square sks-square" style={hueStyle(h)}>
              <Line kind="sq-title" bars={['80%', '52%']} h={22} />
              <Line kind="sq-text" bars={['88%', '56%']} h={12} />
              <Line kind="sq-foot" bars={['44%']} h={12} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** «Ещё»: заголовок, лист «Терапия» и список разделов со знаком слева. */
export function MoreSkeleton() {
  return (
    <div className="ds-page sks-page" data-testid="more-skeleton">
      <Head title="70%" />
      <div className="pp-paper sks-paper sks-sheet" style={hueStyle(70)}>
        <Skeleton width={72} height={11} />
        <Skeleton width="86%" height={22} radius="var(--r-8)" />
        <Skeleton width={180} height={44} radius="var(--r-16)" />
      </div>
      <div className="sks-card"><Rows n={5} /></div>
    </div>
  );
}

export function TherapistTodaySkeleton() {
  return (
    <div className="ds-page sks-page sks-wide" data-testid="therapist-today-skeleton">
      <div className="pp-block pp-block--head sks-hello" aria-hidden="true">
        <div className="pp-hero-body">
          <div className="ds-eyebrow">{formatGreetingDate()}</div>
          <Ghost part="hello" className="sks-hello-was"><div className="sks-hello-name"><Skeleton width="min(280px, 80%)" height="66%" /></div></Ghost>
        </div>
        <SessionsLineSkeleton />
      </div>
      <TodaySkeletonBody />
    </div>
  );
}

/** Карточка клиента: шапка и та вкладка, что в адресе, — тем же силуэтом, что у самой карточки (therapist/ClientTabSkeleton.tsx). */
export function ClientCardSkeleton({ tab }: { tab?: ClientTab }) {
  return (
    <div className="sks-card-page" data-testid="client-card-skeleton">
      <CardHeadSkeleton tab={tab} />
      <ClientTabSkeleton tab={tab} />
    </div>
  );
}

/** Силуэт раздела по адресу: «Сегодня», «Записи», «Практики» и «Ещё» клиента, «Сегодня» и карточка терапевта, остальное — общий. */
export function SectionSkeleton({ pathname, therapistMode }: { pathname: string; therapistMode: boolean }) {
  if (therapistMode) {
    if (pathname === '/cabinet/today') return <TherapistTodaySkeleton />;
    if (pathname === '/cabinet') return <ClientsSkeleton />;
    if (pathname === '/cabinet/guide') return <GuidePageSkeleton />;
    const card = /^\/cabinet\/(?!tasks$)[^/]+/.test(pathname);
    return card ? <ClientCardSkeleton tab={clientTabFromPath(pathname) ?? 'overview'} /> : <ScreenSkeleton />;
  }
  const seg = pathname.split('/')[1] || 'today';
  if (seg === 'today') return <ClientTodaySkeleton />;
  if (seg === 'more') return <MoreSkeleton />;
  if (seg === 'practice') return <PracticeSkeleton />;
  return seg === 'diary' ? <DiaryFeedSkeleton /> : <ScreenSkeleton />;
}

/** Нижняя панель телефона в силуэте (на ≥768 скрыта правилом .mobile-nav): у терапевта — сама панель, она не
 *  нажимается; у клиента — три места. */
export function MobileNavSkeleton({ therapist }: { therapist: boolean }) {
  if (therapist) return <div className="sks-nav-still" inert><MobileNav items={[]} therapist onProfile={() => undefined} /></div>;
  return (
    <div className="mobile-nav sks-mobile-nav" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span key={i} className="sks-mobile-nav-item"><Skeleton width={30} height={18} radius="var(--r-8)" /><Skeleton width={44} height={9} /></span>
      ))}
    </div>
  );
}
