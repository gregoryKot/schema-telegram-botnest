import { Skeleton } from '../../components/Skeleton';
import { modeGroupLook } from '../../../../shared/src/theme/entityLook'; import { sheetVars } from '../../../../shared/src/theme/paperSheet';
import { PREP_TILES } from './GuidePrepTiles';
const MODE_HUES = (['child', 'coping_surrender', 'coping_avoidance', 'coping_overcompensation', 'critic', 'healthy'] as const).map((id) => modeGroupLook(id).hue);
/** Силуэт «Справочника»: поиск, переключатель и сетка плиток «Перед сессией» (`prep`) или карточек групп — тех же цветов. */
export function GuideReferenceSkeleton({ prep = false }: { prep?: boolean }) {
  const plates = (prep ? PREP_TILES.map((t) => t.hue) : MODE_HUES).map((hue, i) => <Skeleton key={i} className="pp-paper" height={prep ? 132 : 96} radius={16} style={{ ...sheetVars(hue), background: 'var(--sheet)' }} />);
  return (
    <div aria-hidden className="gr-column gr-ref">
      <Skeleton height={44} radius={12} />
      <Skeleton width={300} height={34} radius={16} style={{ maxWidth: '100%' }} />
      <div className="gr-wrap">
        <div className={prep ? 'gr-prep' : 'gr-list gr-list--cards'}>{prep ? plates : <div className="gr-rows">{plates}</div>}</div>
      </div>
    </div>
  );
}
