// «Весь случай»: всё записанное одним документом, что ещё связать, печать и текст.
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../../api';
import { CopyFailedHint } from '../../../../../shared/src/components/CopyFailedHint';
import { trackConceptFullCopied, trackConceptFullPrinted } from '../../../../../shared/src/share/analyticsFullConcept';
import type { ClientNameSource } from '../../../../../shared/src/therapy/clientInitials';
import { formatDateString } from '../../../../../shared/src/utils/calendarDate';
import { todayStr } from '../../../../../shared/src/utils/format';
import { useCopyToClipboard } from '../../../../../shared/src/utils/useCopyToClipboard';
import { usePrintSheet } from '../../../utils/usePrintSheet';
import { printClientName } from '../plan/path/pathPrintModel';
import { FC_SCALES, fcCase } from './fcCase';
import { FcCaseBrief, FcCaseParts } from './FcCaseParts';
import { fcCaseText } from './fcCaseText';
import { fcGaps, type FcGap } from './fcGaps';
import { FC_SCREEN_CHAPTERS } from './fcChapters';
import type { Doc, FcQuestion } from './fcTypes';
import '../../../styles/full-concept-case.css';

const SHOWN = 3;

function Gaps({ gaps, onGo }: { gaps: FcGap[]; onGo: (to: string) => void }) {
  const [all, setAll] = useState(false);
  if (!gaps.length) return null;
  const shown = all || gaps.length <= SHOWN + 1 ? gaps : gaps.slice(0, SHOWN);
  return (
    <section className="fc-gaps" aria-label="Что ещё связать">
      <h3 className="ds-label">Что ещё связать</h3>
      {shown.map((g) => (
        <button key={g.text} type="button" className="fc-gap fc-tone" data-to={g.to} onClick={() => onGo(g.to)}
          style={{ '--h': FC_SCREEN_CHAPTERS.find((c) => c.id === g.chapter)?.hue } as React.CSSProperties}>
          <span className="fc-dot" aria-hidden="true" />
          <span className="fc-gap-text">{g.text}</span>
          <span aria-hidden="true">→</span>
        </button>
      ))}
      {shown.length < gaps.length && <button type="button" className="ds-link fc-gaps-more" onClick={() => setAll(true)}>ещё {gaps.length - shown.length}</button>}
    </section>
  );
}

interface Props {
  doc: Doc;
  questions: FcQuestion[];
  client: ClientNameSource;
  onGo: (to: string) => void;
  onToc: () => void;
  onStart: () => void;
}

export function FcCaseView({ doc, questions, client, onGo, onToc, onStart }: Props) {
  const model = fcCase(doc);
  const { printing, print } = usePrintSheet();
  const { copied, failed, copy } = useCopyToClipboard();
  const title = `Разбор случая · ${printClientName(client)}`;
  const date = formatDateString(todayStr(), { day: 'numeric', month: 'long', year: 'numeric' });
  const empty = !model.parts.length;
  return (
    <div className="fc-case">
      <button type="button" className="ds-link fc-case-back" onClick={onToc}>‹ К главам</button>
      <h2 className="ds-h2 fc-case-h">Весь случай</h2>
      {empty ? (
        <>
          <p className="fc-case-empty">Здесь соберётся всё записанное, одним листом.</p>
          <button type="button" className="ds-btn ds-btn--primary fc-case-start" onClick={onStart}>К первому вопросу</button>
        </>
      ) : (
        <>
          <div className="fc-case-actions">
            <button type="button" className="ds-link" onClick={() => { trackConceptFullPrinted(api); print(); }}>Печать</button>
            <button type="button" className="ds-link" onClick={() => void copy(fcCaseText(model, title, date)).then((ok) => ok && trackConceptFullCopied(api))}>
              {copied ? 'Скопировано' : 'Скопировать текст'}
            </button>
          </div>
          <CopyFailedHint show={failed} />
          <p className="ds-sub fc-case-note">В записях могут быть личные подробности — стоит перечитать перед отправкой.</p>
          <FcCaseBrief model={model} go={onGo} />
          <Gaps gaps={fcGaps(doc, questions)} onGo={onGo} />
          <p className="ds-sub fc-case-note">{FC_SCALES}</p>
          <FcCaseParts model={model} go={onGo} />
        </>
      )}
      {printing && createPortal(
        <article className="prt-sheet">
          <header className="prt-head">
            <h1>{title}</h1>
            <p>напечатано {date}</p>
            <p>{FC_SCALES}</p>
          </header>
          <FcCaseBrief model={model} />
          <FcCaseParts model={model} />
        </article>,
        document.body,
      )}
    </div>
  );
}
