import type { CSSProperties, ReactNode } from 'react';
import { BAND_HUE } from './productContent';
import '../../styles/product-landing-journal.css';

// Серая полоса-плитка лендинга: «Как это работает», «Приложение», «Вопросы»; --h берут сцены внутри.
export function PaperBand({ id, calm, children }: { id: keyof typeof BAND_HUE; calm?: boolean; children: ReactNode }) {
  return (
    <section id={id} className={`pl2-sec pl2-band${calm ? ' pl2-band--calm' : ''}`} style={{ '--h': BAND_HUE[id] } as CSSProperties}>
      {children}
    </section>
  );
}
