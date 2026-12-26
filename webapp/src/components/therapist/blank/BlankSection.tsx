import type { ReactNode } from 'react';
import type { SignKey } from '../../../../../shared/src/theme/entityLook';
import { SignArt } from '../../art/SignArt';
import '../../../styles/therapist-concept.css'; // .tcp-blank-h, .tcp-blank, .tcp-blank-col
import '../../../styles/therapist-blank.css';

/** Раздел «бланка»: крупный serif-заголовок со знаком, тонкая линия под ним, справа мелкая подпись (`meta`: дата, число). */
export function BlankSection({ sign, title, meta, action, children }: { sign: SignKey; title: string; meta?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <div className="tcp-blank-h"><SignArt sign={sign} size="row" /><h3>{title}</h3>{action}{meta != null && <small>{meta}</small>}</div>
      {children}
    </section>
  );
}
