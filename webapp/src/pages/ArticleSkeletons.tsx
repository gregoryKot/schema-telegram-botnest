// Силуэты загрузки /articles и статьи (pages/ArticlesPage.tsx) — по форме контента: обложка той же пропорции,
// что у ArticleCard (styles/article-card.css), статья — шапка, обложка .ac-cover--hero и начало текста.
import { Skeleton, SkeletonLines } from '../components/Skeleton';

/** Сетка списка: карточки с обложкой, заголовком в две строки, подписью и датой. */
export function ArticleGridSkeleton() {
  return (
    <div className="art-grid" aria-hidden="true">
      {[0, 1, 2, 3].map((k) => (
        <div key={k} className="ac-card">
          <Skeleton className="ac-skel-cover" height="auto" radius={24} />
          <div className="ac-body">
            <Skeleton width={120} height={16} />
            <SkeletonLines widths={['84%', '52%']} height={20} />
            <SkeletonLines widths={['96%', '70%']} height={14} gap={14} />
            <div className="ac-skel-more"><SkeletonLines widths={['92%', '98%', '54%']} height={16} gap={15} /></div>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Статья: дата, заголовок, подпись, обложка шапки и первые строки текста. */
export function ArticleSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="pp-block pp-block--head art-head">
        <Skeleton width={200} height={12} />
        <SkeletonLines widths={['94%', '62%']} height={36} gap={14} />
        <SkeletonLines widths={['96%', '58%']} height={14} gap={13} />
      </div>
      <Skeleton className="ac-skel-hero" height="auto" radius={24} />
      <SkeletonLines widths={['100%', '97%', '99%', '64%']} gap={16} />
    </div>
  );
}
