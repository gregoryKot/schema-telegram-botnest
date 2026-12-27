// Под заголовком: строка «как отвечать» и раскрываемое «Зачем и пример».
import { useState } from 'react';
import { FcExampleLines } from './FcExampleLines';
import { EXAMPLE_LABEL, FC_EXAMPLE } from './help/fcExample';
import { FC_HELP } from './help/fcHelp';
import type { FcHelpKey } from './help/fcHelpTypes';
import { isFcHelpWide, type FcHelpState } from './useFcHelp';
import '../../../styles/full-concept-help.css';

/** Столько пунктов «как отвечать» видно сразу: длинный список не уводит поле ответа вниз. */
const HOW_SHOWN = 3;
/** Столько полей примера видно сразу в колонке: длинный пример не тяжелее самой формы. */
const LINES_SHOWN = 2;

interface Props {
  help: FcHelpKey;
  /** Заголовок вопроса: совпал с заголовком примера — пример его не повторяет. */
  title: string;
  state: FcHelpState;
}

export function FcHelpPanel({ help, title, state }: Props) {
  const { open } = state;
  const { hint, why, how } = FC_HELP[help];
  const example = FC_EXAMPLE[help];
  const [allHow, setAllHow] = useState(false);
  // В колонке справа пример виден сразу; под вопросом — по тапу, чтобы поле ответа оставалось рядом.
  const [shown, setShown] = useState(isFcHelpWide);
  // Под вопросом пример открыт тапом — значит, нужен целиком.
  const [allLines, setAllLines] = useState(() => !isFcHelpWide());
  const cut = example.lines.length > LINES_SHOWN + 1 && !allLines;
  const short = how.length > HOW_SHOWN + 1 && !allHow;
  return (
    <>
      <p className="fc-hint">{hint}</p>
      <button type="button" className="ds-btn ds-btn--secondary fc-help-toggle" aria-expanded={open} onClick={() => state.setOpen(!open)}>
        {open ? 'Свернуть объяснение' : 'Зачем и пример'}
        <span aria-hidden="true">{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <div className="fc-help">
          <h4 className="fc-help-h">Зачем</h4>
          <p>{why}</p>
          <h4 className="fc-help-h">Как отвечать</h4>
          <ul>{(short ? how.slice(0, HOW_SHOWN) : how).map((line) => <li key={line}>{line}</li>)}</ul>
          {short && <button type="button" className="ds-link fc-help-link" onClick={() => setAllHow(true)}>Все {how.length} пунктов ▾</button>}
          {shown && (
            <figure className="fc-example">
              <figcaption>Пример · {EXAMPLE_LABEL.toLowerCase()}</figcaption>
              {example.title !== title && <p className="fc-example-title">{example.title}</p>}
              <FcExampleLines example={cut ? { ...example, lines: example.lines.slice(0, LINES_SHOWN) } : example} brief />
              {cut && <button type="button" className="ds-link fc-help-link" onClick={() => setAllLines(true)}>Пример дальше ▾</button>}
            </figure>
          )}
          <div className="fc-help-links">
            <button type="button" className="ds-link fc-help-link" aria-expanded={shown} onClick={() => setShown(!shown)}>{shown ? 'Скрыть пример ▴' : 'Показать пример ▾'}</button>
            <button type="button" className="ds-link fc-help-link" onClick={() => state.setExample('question')}>Весь пример целиком →</button>
          </div>
        </div>
      )}
    </>
  );
}
