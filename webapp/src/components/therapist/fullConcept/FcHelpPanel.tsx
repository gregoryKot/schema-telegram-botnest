// Под заголовком: строка «как отвечать» и раскрываемое «Зачем и пример».
import { useState } from 'react';
import { Disclosure } from '../../../../../shared/src/components/Disclosure';
import { FcExampleLines } from './FcExampleLines';
import { EXAMPLE_LABEL, FC_EXAMPLE } from './help/fcExample';
import { FC_HELP } from './help/fcHelp';
import type { FcHelpKey, FcOwnHelp } from './help/fcHelpTypes';
import type { FcHelpState } from './useFcHelp';
import '../../../styles/full-concept-help.css';

/** Столько пунктов «как отвечать» видно сразу: длинный список не уводит поле ответа вниз. */
const HOW_SHOWN = 3;
/** Тихий вид раскрывашки: подсказка не спорит с вопросом. */
const QUIET_FOLD = { root: 'ds-fold fc-help-fold', btn: 'ds-fold-btn', label: 'fc-help-label', chev: 'ds-fold-chev', body: 'ds-fold-body' };

interface Props {
  help: FcHelpKey | FcOwnHelp;
  /** Заголовок вопроса: совпал с заголовком примера — пример его не повторяет. */
  title: string;
  state: FcHelpState;
}

export function FcHelpPanel({ help, title, state }: Props) {
  const own = typeof help === 'object' ? help : null;
  const { hint, why, how } = own ?? FC_HELP[help as FcHelpKey];
  const example = own ? null : FC_EXAMPLE[help as FcHelpKey];
  const [allHow, setAllHow] = useState(false);
  const short = how.length > HOW_SHOWN + 1 && !allHow;
  return (
    <>
      <p className="fc-hint">{hint}</p>
      <Disclosure classes={QUIET_FOLD} title="Зачем и пример" open={state.open} onToggle={() => state.setOpen(!state.open)}>
        <div className="fc-help">
          <h4 className="fc-help-h">Зачем</h4>
          <p>{why}</p>
          <h4 className="fc-help-h">Как отвечать</h4>
          <ul>{(short ? how.slice(0, HOW_SHOWN) : how).map((line) => <li key={line}>{line}</li>)}</ul>
          {short && <button type="button" className="ds-link fc-help-link" onClick={() => setAllHow(true)}>Все {how.length} пунктов</button>}
          <Disclosure classes={QUIET_FOLD} title="Показать пример">
            <figure className="fc-example">
              <figcaption>Пример · {EXAMPLE_LABEL.toLowerCase()}</figcaption>
              {example && example.title !== title && <p className="fc-example-title">{example.title}</p>}
              {example ? <FcExampleLines example={example} brief /> : <p>{own?.example}</p>}
            </figure>
          </Disclosure>
          {example && <button type="button" className="ds-link fc-help-link" onClick={() => state.setExample('question')}>Весь пример целиком →</button>}
        </div>
      </Disclosure>
    </>
  );
}
