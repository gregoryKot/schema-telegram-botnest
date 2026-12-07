import { divergencesOf } from '../../../../../shared/src/schemaTherapy/guide/divergences';
import { DIVERGENCE_TITLE } from '../../../../../shared/src/schemaTherapy/guide/divergenceTypes';
import { useTr } from '../../../utils/addressForm';
import { GuideSection } from './GuideSection';
import { Cited } from './GuideText';

/** «Авторы расходятся»: спор записан один раз (divergences.ts), листы режима, техники, запроса и «Для терапевта» показывают его одним блоком. */
export function GuideDivergences({ ids, address }: { ids?: string[]; address?: string }) {
  const items = divergencesOf(useTr(), ids);
  if (items.length === 0) return null;
  return (
    <GuideSection title={DIVERGENCE_TITLE} address={address}>
      {items.map((d) => (
        <div key={d.id} className="gd-divergence">
          <h4 className="gd-divergence-title">{d.title}</h4>
          <p className="gd-text"><Cited text={d.question} /></p>
          <ul className="gd-points">
            {d.positions.map((p) => (
              <li key={p.authors}><span className="gd-divergence-who">{p.authors}</span> — <Cited text={p.stance} /></li>
            ))}
          </ul>
          {d.practice && <p className="gd-text"><Cited text={d.practice} /></p>}
        </div>
      ))}
    </GuideSection>
  );
}
