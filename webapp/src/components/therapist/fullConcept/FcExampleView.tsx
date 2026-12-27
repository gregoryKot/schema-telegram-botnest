// «Пример заполнения»: весь вымышленный случай по главам. Документа клиента не видит.
import { useLayoutEffect, useRef } from 'react';
import { SignArt } from '../../art/SignArt';
import { FcExampleLines } from './FcExampleLines';
import { EXAMPLE_BAR, EXAMPLE_INTRO, FC_EXAMPLE } from './help/fcExample';
import type { FcHelpKey } from './help/fcHelpTypes';
import { FC_SCREEN_CHAPTERS } from './fcChapters';
import '../../../styles/full-concept-help.css';

interface Props {
  from: 'toc' | 'question';
  /** Вопрос на экране: пришли с него — раскрыта его глава. */
  current: FcHelpKey;
  onBack: () => void;
}

export function FcExampleView({ from, current, onBack }: Props) {
  const chapters = FC_SCREEN_CHAPTERS;
  const opened = from === 'question' ? FC_EXAMPLE[current].chapter : chapters[0].id;
  const top = useRef<HTMLDivElement>(null);
  const toTop = () => top.current?.closest('.cfs-body')?.scrollTo?.(0, 0);
  useLayoutEffect(() => { toTop(); }, []);
  return (
    <div className="fc fc--case fc-ex" ref={top}>
      <div className="fc-ex-bar">
        <button type="button" className="ds-link fc-ex-back" onClick={() => { toTop(); onBack(); }}>{from === 'question' ? '‹ К вопросу' : '‹ К главам'}</button>
        <span className="fc-ex-badge">{EXAMPLE_BAR}</span>
      </div>
      <h2 className="ds-h2">Пример заполнения</h2>
      <p className="fc-ex-intro">{EXAMPLE_INTRO}</p>
      {chapters.map((c) => (
        <details key={c.id} className="fc-ex-chapter" open={c.id === opened} style={{ '--h': c.hue } as React.CSSProperties}>
          <summary>
            <span className="pp-row-art fc-sign" aria-hidden="true"><SignArt sign={c.sign} size="row" /></span>
            <span className="fc-ex-head">
              <span className="fc-ex-title">{c.title}</span>
              <span className="ds-sub">{c.about}</span>
            </span>
          </summary>
          {Object.entries(FC_EXAMPLE).filter(([, e]) => e.chapter === c.id).map(([key, e]) => (
            <section key={key} className="fc-ex-item">
              <h3>{e.title}</h3>
              <FcExampleLines example={e} />
            </section>
          ))}
        </details>
      ))}
    </div>
  );
}
