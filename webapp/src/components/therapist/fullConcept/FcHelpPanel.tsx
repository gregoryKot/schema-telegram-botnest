// Под заголовком: строка «как отвечать» и раскрываемое «Зачем и пример».
import { FcExampleLines } from './FcExampleLines';
import { EXAMPLE_LABEL, FC_EXAMPLE } from './help/fcExample';
import { FC_HELP } from './help/fcHelp';
import type { FcHelpKey } from './help/fcHelpTypes';
import type { FcHelpState } from './useFcHelp';
import '../../../styles/full-concept-help.css';

interface Props {
  help: FcHelpKey;
  /** Заголовок вопроса: совпал с заголовком примера — пример его не повторяет. */
  title: string;
  /** Зачем глава — там, где оно не стоит над вопросом. */
  about?: string;
  state: FcHelpState;
}

export function FcHelpPanel({ help, title, about, state }: Props) {
  const { open } = state;
  const { hint, why, how } = FC_HELP[help];
  const example = FC_EXAMPLE[help];
  return (
    <>
      <p className="fc-hint">{hint}</p>
      <button type="button" className="fc-help-toggle" aria-expanded={open} onClick={() => state.setOpen(!open)}>
        {open ? 'Свернуть объяснение' : 'Зачем и пример'}
        <span aria-hidden="true">{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <div className="fc-help">
          <h4 className="fc-help-h">Зачем</h4>
          <p>{why}</p>
          {about && <p className="fc-help-chapter">Вся глава: {about}</p>}
          <h4 className="fc-help-h">Как отвечать</h4>
          <ul>{how.map((line) => <li key={line}>{line}</li>)}</ul>
          <figure className="fc-example">
            <figcaption>Пример · {EXAMPLE_LABEL.toLowerCase()}</figcaption>
            {example.title !== title && <p className="fc-example-title">{example.title}</p>}
            <FcExampleLines example={example} />
          </figure>
          <button type="button" className="ds-link fc-help-all" onClick={() => state.setExample('question')}>Весь пример целиком →</button>
        </div>
      )}
    </>
  );
}
