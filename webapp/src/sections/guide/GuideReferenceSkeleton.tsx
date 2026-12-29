import { Skeleton } from '../../components/Skeleton';
import { PageHead, PageTabs } from '../../components/therapist/PageSkeletonParts';

/** Тело «Справочника»: поиск, вкладки и плитки «Перед сессией». Одно у раздела и у оболочки. */
export function GuideReferenceSkeleton() {
  return (
    <div aria-hidden className="sks-clients">
      <Skeleton height={44} radius="var(--r-16)" />
      <PageTabs first={132} rest={[48, 38, 47, 82, 110, 85, 92]} />
      <div className="sks-tt-cq">
        <div className="sks-tt-tiles">{[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="sks-gr-tile" height="auto" radius="var(--r-16)" />)}</div>
      </div>
    </div>
  );
}

/** Силуэт раздела в оболочке: шапка и то же тело. */
export const GuidePageSkeleton = () => (
  <div className="ds-page sks-page" data-testid="guide-skeleton"><PageHead kind="guide" w={237} /><GuideReferenceSkeleton /></div>
);
