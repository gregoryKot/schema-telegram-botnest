import { Skeleton } from '../../components/Skeleton';

/** Силуэт «Справочника»: строка поиска, переключатель и сетка — плиток «Перед сессией» (`prep`) или карточек групп. */
export function GuideReferenceSkeleton({ prep = false }: { prep?: boolean }) {
  return (
    <div aria-hidden className="gr-column gr-ref">
      <Skeleton height={44} radius={12} />
      <Skeleton width={300} height={34} radius={16} style={{ maxWidth: '100%' }} />
      <div className="gr-wrap">
        <div className={prep ? 'gr-prep' : 'gr-list gr-list--cards'}>
          {prep ? [0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} height={132} radius={16} />)
            : <div className="gr-rows">{[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} height={96} radius={16} />)}</div>}
        </div>
      </div>
    </div>
  );
}
