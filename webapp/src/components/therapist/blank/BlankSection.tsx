import type { ReactNode } from 'react';
import '../../../styles/therapist-concept.css'; // .tcp-blank-h, .tcp-blank, .tcp-blank-col
import '../../../styles/therapist-blank.css';

/** Раздел «бланка»: заголовок одного вида на всех вкладках (без знака и линии), справа действие и подпись `meta`. */
export function BlankSection({ title, meta, action, className, children }: { className?: string; title: string; meta?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className={className}>
      <div className="tcp-blank-h"><h3>{title}</h3>{action}{meta != null && <small>{meta}</small>}</div>
      {children}
    </section>
  );
}
