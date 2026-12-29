// «Весь случай»: всё записанное одним документом, что ещё связать, печать и текст.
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
import { CaseMoreMenu } from '../CaseMoreMenu';
import { GlyphArrowLeft } from '../../exercises/ExGlyphs';
import { fcCase } from './fcCase';
import { FcCaseParts } from './FcCaseChapters';
import { FcCaseBrief } from './FcCaseParts';
import { fcCaseText } from './fcCaseText';
import { fcGaps, type FcGap } from './fcGaps';
import type { Doc, FcQuestion } from './fcTypes';
import '../../../styles/full-concept-case.css';

const SHOWN = 3;

type GapsProps = { gaps: FcGap[]; all: boolean; onAll: () => void; onGo: (to: string) => void };

function Gaps({ gaps, all, onAll, onGo }: GapsProps) {
  if (!gaps.length) return null;
  const shown = all || gaps.length <= SHOWN + 1 ? gaps : gaps.slice(0, SHOWN);
  return (
    <section className="fc-gaps" aria-label="Что ещё связать">
      <h3 className="ds-label">Что ещё связать</h3>
      {shown.map((g) => (
        <button key={g.text} type="button" className="fc-gap" data-to={g.to} onClick={() => onGo(g.to)}>
          <span className="fc-gap-text">{g.text}</span>
          <span aria-hidden="true">→</span>
        </button>
      ))}
      {shown.length < gaps.length && <button type="button" className="ds-link fc-gaps-more" onClick={onAll}>ещё {gaps.length - shown.length}</button>}
    </section>
  );
}

interface Props {
  doc: Doc;
  questions: FcQuestion[];
  client: ClientNameSource;
  allGaps: boolean;
  onAllGaps: () => void;
  openParts: string[] | null; onOpenParts: (next: string[]) => void;
  onGo: (to: string) => void;
  onToc: () => void;
  onStart: () => void;
}

export function FcCaseView({ doc, questions, client, allGaps, onAllGaps, openParts, onOpenParts, onGo, onToc, onStart }: Props) {
  const model = fcCase(doc);
  const { printing, print } = usePrintSheet();
  const { copied, failed, copy } = useCopyToClipboard();
  const title = `Разбор случая · ${printClientName(client)}`;
  const date = formatDateString(todayStr(), { day: 'numeric', month: 'long', year: 'numeric' });
  const empty = !model.parts.length;
  return (
    <div className="fc-case">
      <button type="button" className="ds-back fc-case-back" onClick={onToc}><GlyphArrowLeft /> К главам</button>
      <div className="fc-case-top">
        <h2 className="fc-case-h">Весь случай</h2>
        {!empty && <CaseMoreMenu actions={[{ label: 'Печать', run: () => { trackConceptFullPrinted(api); print(); } },
          { label: 'Скопировать текст', run: () => void copy(fcCaseText(model, title, date)).then((ok) => ok && trackConceptFullCopied(api)) }]} />}
      </div>
      {empty ? (
        <>
          <p className="fc-case-empty">Здесь соберётся всё записанное, одним листом.</p>
          <button type="button" className="ds-btn fc-case-start" onClick={onStart}>К первому вопросу</button>
        </>
      ) : (
        <>
          {copied && <p className="ds-sub fc-case-note" role="status">Скопировано</p>}
          <CopyFailedHint show={failed} />
          <p className="ds-sub fc-case-note">В записях могут быть личные подробности — стоит перечитать перед отправкой.</p>
          <FcCaseBrief model={model} go={onGo} />
          <Gaps gaps={fcGaps(doc, questions)} all={allGaps} onAll={onAllGaps} onGo={onGo} />
          <FcCaseParts model={model} go={onGo} open={openParts} onOpen={onOpenParts} />
          {model.scales && <p className="ds-sub fc-case-note fc-case-scales">{model.scales}</p>}
        </>
      )}
      {printing && createPortal(
        <article className="prt-sheet">
          <header className="prt-head">
            <h1>{title}</h1>
            <p>напечатано {date}</p>
            {model.scales && <p>{model.scales}</p>}
          </header>
          <FcCaseBrief model={model} />
          <FcCaseParts model={model} />
        </article>,
        document.body,
      )}
    </div>
  );
}
