import { Skeleton, SkeletonList } from '../../components/Skeleton';

/** Силуэт «Справочника»: строка поиска, переключатель и сетка карточек групп — в те же колонки, что карточки. */
export function GuideReferenceSkeleton() {
  return (
    <div aria-hidden className="gr-column">
      <Skeleton height={44} radius={12} />
      <Skeleton width={300} height={34} radius={16} style={{ maxWidth: '100%' }} />
      <div className="gr-wrap">
        <div className="gr-list gr-list--cards">
          <div className="gr-rows">
            {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} height={96} radius={16} />)}
          </div>
        </div>
      </div>
    </div>
  );
}
