import type { CSSProperties } from 'react';
import { EntitySheet } from '../paper/EntitySheet';
import { ENTITY_LOOK } from '../../../../shared/src/theme/entityLook';
import { glue } from '../../../../shared/src/utils/typo';
import { TherapistRequestFlow } from '../settingsSheet/TherapistRequestFlow';
import { useSpecialistTexts } from './useSpecialistTexts';
import { FullSheet } from '../FullSheet';
import '../../styles/client-why.css';
import '../../styles/therapy-bridge.css';

/** Лист «Специалистам»: что даёт кабинет, сколько стоит сейчас, и та же заявка, что в настройках. */
export function SpecialistSheet({ onClose }: { onClose: () => void }) {
  const t = useSpecialistTexts();
  return (
    <FullSheet label={t.sheetEyebrow} onClose={onClose}>
      <div className="cw-inner th-spec" style={{ '--h': ENTITY_LOOK.therapist.hue } as CSSProperties}>
        <EntitySheet look="therapist" titleAs="h1" label={t.sheetEyebrow} title={t.sheetTitle} sub={t.sheetLead} />
        <section className="th-spec-block" aria-labelledby="th-spec-points">
          <h2 className="ds-label" id="th-spec-points">{t.pointsHead}</h2>
          <ul className="th-spec-points">
            {t.points.map((p) => (
              <li key={p.title}>
                <strong>{p.title}</strong>
                <span>{glue(p.text)}</span>
              </li>
            ))}
          </ul>
          <p className="th-spec-free">{glue(t.free)}</p>
        </section>
        <section className="th-spec-block" aria-labelledby="th-spec-form">
          <h2 className="ds-label" id="th-spec-form">{t.formHead}</h2>
          <TherapistRequestFlow />
        </section>
      </div>
    </FullSheet>
  );
}
