import { Skeleton } from '../../components/Skeleton';
import { LineTabs } from '../../components/LineTabs';
import { PageHeader } from '../../components/PageHeader';
import { NeutralTile } from '../../components/therapist/PageSkeletonParts';
import { PREP_TILES } from './guideTabs';
import { GUIDE_TABS, useGuideView } from './useGuideView';
import { GuideNote } from './GuideNote';

const nothing = () => undefined;

/** Тело «Справочника»: поиск, вкладки и названия плиток «Перед сессией» известны заранее, ждём знаки и листы. */
export function GuideReferenceSkeleton({ home = false }: { home?: boolean }) {
  const { tab } = useGuideView(home ? 'prep' : 'modes', home);
  const prep = tab === 'prep';
  return (
    <div aria-hidden="true" inert className="sks-guide">
      <input className="ds-input ds-input--search sks-gr-search" readOnly placeholder={prep ? 'Другая ситуация: опаздывает, болтает…' : 'Найти по названию или тексту'} />
      <LineTabs look="scroll" label="Разделы справочника" tabs={GUIDE_TABS} value={tab} onPick={nothing} />
      {prep ? (
        <div className="sks-tt-cq"><div className="sks-tt-tiles">{PREP_TILES.map((t) => (
          <div key={t.id} className="sks-gr-tile"><Skeleton width={44} height={24} /><div><div className="sks-gr-name">{t.title}</div><div className="sks-gr-sub">{t.sub}</div></div></div>
        ))}</div></div>
      ) : <NeutralTile />}
    </div>
  );
}

/** Силуэт раздела в оболочке: шапка, то же тело и сноска. */
export const GuidePageSkeleton = () => (
  <div className="ds-page sks-page" data-testid="guide-skeleton">
    <PageHeader eyebrow="Практика" title="Справочник" />
    <GuideReferenceSkeleton home />
    <div className="sks-gr-note" aria-hidden="true" inert><GuideNote /></div>
  </div>
);
