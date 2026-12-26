import type { ReactNode } from 'react';
import { PAPER_HUE } from '../../../../../../shared/src/theme/signKeys';
import { hueStyle } from '../../../../lib/tone';
import { SignArt } from '../../../art/SignArt';

/** Главный лист вкладки — бумага ближайшей сессии: надзаголовок, дела, «+ Свой пункт». */
export function SessionSheet({ eyebrow, title, lead, children }: {
  eyebrow: string; title?: string; lead?: string; children: ReactNode;
}) {
  return (
    <section className="pp-paper ps-sheet" style={hueStyle(PAPER_HUE.sky)} aria-label={eyebrow}>
      <span className="ps-sheet-art" aria-hidden><SignArt sign="haven" size="row" /></span>
      <div className="ps-sheet-body">
        <p className="ps-eye">{eyebrow}</p>
        {title && <h2 className="ps-title">{title}</h2>}
        {lead && <p className="ps-lead">{lead}</p>}
        {children}
      </div>
    </section>
  );
}
