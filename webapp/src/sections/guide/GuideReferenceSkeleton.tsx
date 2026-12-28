import { Skeleton } from '../../components/Skeleton';
import { modeGroupLook } from '../../../../shared/src/theme/entityLook'; import { sheetVars } from '../../../../shared/src/theme/paperSheet';
const MODE_HUES = (['child', 'coping_surrender', 'coping_avoidance', 'coping_overcompensation', 'critic', 'healthy'] as const).map((id) => modeGroupLook(id).hue);
/** Силуэт «Справочника»: поиск, переключатель и сетка карточек — одна на все вкладки. */
export function GuideReferenceSkeleton() {
  const plates = MODE_HUES.map((hue, i) => <Skeleton key={i} className="pp-paper" height={96} radius={16} style={{ ...sheetVars(hue), background: 'var(--sheet)' }} />);
  return (
    <div aria-hidden className="gr-column gr-ref">
      <Skeleton height={44} radius={12} />
      <Skeleton width={300} height={34} radius={16} style={{ maxWidth: '100%' }} />
      <div className="gr-wrap">
        <div className="gr-list gr-list--cards"><div className="gr-rows">{plates}</div></div>
      </div>
    </div>
  );
}
