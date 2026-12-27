// «Пример заполнения»: весь вымышленный случай по главам. Документа клиента не видит.
import { SignArt } from '../../art/SignArt';
import { FcExampleLines } from './FcExampleLines';
import { EXAMPLE_INTRO, EXAMPLE_LABEL, FC_EXAMPLE } from './help/fcExample';
import type { FcHelpKey } from './help/fcHelpTypes';
import type { FcChapter } from './fcChapters';
import '../../../styles/full-concept-help.css';

interface Props {
  chapters: FcChapter[];
  /** С какого вопроса пришли: его глава раскрыта. */
  open?: FcHelpKey;
  back: string;
  onBack: () => void;
}

export function FcExampleView({ chapters, open, back, onBack }: Props) {
  const current = open ? FC_EXAMPLE[open].chapter : chapters[0].id;
  return (
    <div className="fc-ex">
      <button type="button" className="ds-link fc-ex-back" onClick={onBack}>{back}</button>
      <h2 className="ds-h2">Пример заполнения</h2>
      <p className="fc-ex-badge">{EXAMPLE_LABEL}</p>
      <p className="fc-ex-intro">{EXAMPLE_INTRO}</p>
      {chapters.map((c) => (
        <details key={c.id} className="fc-ex-chapter" open={c.id === current} style={{ '--h': c.hue } as React.CSSProperties}>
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
