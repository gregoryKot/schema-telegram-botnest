// Содержимое экрана: оглавление и один вопрос; на телефоне — по очереди.
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import { useTr } from '../../../utils/addressForm';
import { SheetBackContext } from '../sheetBackContext';
import { GlyphArrowLeft } from '../../exercises/ExGlyphs';
import type { ClientDetail } from '../clientSheetTypes';
import { buildQuestions, FC_SCREEN_CHAPTERS } from './fcChapters';
import { FcAside } from './FcAside';
import { FcCaseView } from './FcCaseView';
import { rememberFull } from '../shapeMemory';
import { newId } from './fcLists';
import { chapterStart, resumeId } from './fcModel';
import { fcSources } from './fcSources';
import { FcExampleView } from './FcExampleView';
import { FcQuestionView } from './FcQuestionView';
import { useFcCaseState } from './useFcCaseState';
import { useFcExtra } from './useFcExtra';
import { useFcHelp } from './useFcHelp';
import { useModeCards } from './useModeCards';
import type { Doc, FcAbout } from './fcTypes';

interface Props {
  detail: ClientDetail;
  doc: Doc;
  onChange: (next: Doc) => void;
  onGuide: (about: FcAbout) => void;
}

export function FcBody({ detail, doc, onChange, onGuide }: Props) {
  const tr = useTr();
  const guide = useGuide();
  const close = useContext(SheetBackContext);
  const concerns = useMemo(() => {
    const names = new Map(guide?.buildConcernGuides(tr).map((c) => [c.id, c.name]));
    return detail.activeConcernIds.flatMap((id) => names.get(id) ?? []).join(', ');
  }, [guide, tr, detail.activeConcernIds]);
  const cards = useModeCards();
  const extra = useFcExtra(detail.selectedClient?.urlCode);
  const [draft] = useState(() => ({ cycle: newId(), goal: newId() }));
  const questions = buildQuestions(fcSources(detail), doc, { concerns, cards, extra, draft });
  const [currentId, setCurrentId] = useState(() => resumeId(questions, doc));
  const [view, setView] = useState<'toc' | 'question' | 'case'>('toc');
  const help = useFcHelp();
  // Пришли из «Всего случая» — над вопросом ссылка назад, на то же место.
  const [fromCase, setFromCase] = useState(false);
  const caseScroll = useRef(0);
  const caseState = useFcCaseState();
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => rememberFull(top.current), []);
  const scroller = () => top.current?.closest('.cfs-body');
  useLayoutEffect(() => { if (view === 'case') top.current?.closest('.cfs-body')?.scrollTo?.(0, caseScroll.current); }, [view]);
  const index = Math.max(0, questions.findIndex((q) => q.id === currentId));
  const question = questions[index];
  const chapter = FC_SCREEN_CHAPTERS.find((c) => c.id === question.chapter) ?? FC_SCREEN_CHAPTERS[0];

  function go(id: string) {
    if (id !== currentId) help.leave();
    setCurrentId(id);
    setView('question');
    scroller()?.scrollTo?.(0, 0);
  }
  function showCase(at = 0) {
    caseScroll.current = at;
    setFromCase(false);
    setView('case');
  }
  const next = () => (index + 1 < questions.length ? go(questions[index + 1].id) : close?.());
  if (view === 'case' && detail.selectedClient) {
    return (
      <div className="fc fc--case" ref={top}>
        <FcCaseView doc={doc} questions={questions} client={detail.selectedClient} {...caseState}
          onGo={(id) => { caseScroll.current = scroller()?.scrollTop ?? 0; setFromCase(true); go(id); }}
          onToc={() => { setView('toc'); scroller()?.scrollTo?.(0, 0); }}
          onStart={() => go(questions[0].id)} />
      </div>
    );
  }
  if (help.example) return <FcExampleView from={help.example} current={question.help} onBack={() => help.setExample(null)} />;
  return (
    <div className="fc" data-view={view} ref={top}>
      <FcAside questions={questions} doc={doc} currentChapter={chapter.id} onCase={() => showCase()}
        onExample={() => help.setExample('toc')} onResume={() => go(question.id)}
        onOpen={(id) => { setFromCase(false); go(chapterStart(questions, id, doc)); }} />
      <div className="fc-main">
        {fromCase && <button type="button" className="ds-back fc-from-case" onClick={() => showCase(caseScroll.current)}><GlyphArrowLeft /> Весь случай</button>}
        <FcQuestionView key={question.id} chapter={chapter} question={question} questions={questions} doc={doc}
          onChange={onChange} onToc={() => setView('toc')} onGo={go} onGuide={onGuide} help={help} />
        <div className="fc-nav">
          {index > 0 && <button type="button" className="ds-btn ds-btn--secondary" onClick={() => go(questions[index - 1].id)}>Предыдущий</button>}
          <button type="button" className="ds-btn fc-next" onClick={next}>{index + 1 < questions.length ? 'Дальше' : 'Готово'}</button>
        </div>
      </div>
    </div>
  );
}
