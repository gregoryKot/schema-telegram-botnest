import type { ReactNode } from 'react';
import type { SignKey } from '../../../../../shared/src/theme/entityLook';
import { SignArt } from '../../art/SignArt';
import '../../../styles/therapist-concept.css'; // .tcp-blank-h, .tcp-blank, .tcp-blank-col
import '../../../styles/therapist-blank.css';

/** Раздел «бланка»: serif-заголовок, справа подпись `meta`; со знаком `sign` — тонкая линия под ним, без — чистая строка. */
export function BlankSection({ sign, title, meta, action, children }: { sign?: SignKey; title: string; meta?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <div className={sign ? 'tcp-blank-h' : 'tcp-blank-h tcp-blank-h--plain'}>{sign && <SignArt sign={sign} size="row" />}<h3>{title}</h3>{action}{meta != null && <small>{meta}</small>}</div>
      {children}
    </section>
  );
}
