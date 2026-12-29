// Каркас экрана «по одному вопросу»: оглавление и вопрос, на телефоне — по очереди; документ целиком рисует вызывающий.
// На нём стоят «Полная концептуализация» (FcBody) и «По вопросам» (form/FormBody).
import { useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { SheetBackContext } from '../sheetBackContext';
import { GlyphArrowLeft } from '../../exercises/ExGlyphs';
import { FcAside } from './FcAside';
import type { FcChapter } from './fcChapterList';
import { chapterStart, resumeId } from './fcModel';
import { FcExampleView } from './FcExampleView';
import { FcQuestionView } from './FcQuestionView';
import { useFcCaseState } from './useFcCaseState';
import { useFcHelp } from './useFcHelp';
import type { AnyQuestion, Doc, FcAbout } from './fcTypes';

export type FcCaseNav = ReturnType<typeof useFcCaseState> & { onGo: (to: string) => void; onToc: () => void; onStart: () => void };

interface Props {
  chapters: FcChapter[];
  questions: AnyQuestion[];
  doc: Doc;
  onChange: (next: Doc) => void;
  onGuide: (about: FcAbout) => void;
  caseTitle: string;
  /** Подпись ссылки на документ в оглавлении. */
  caseLabel: string;
  renderCase: (nav: FcCaseNav) => ReactNode;
  /** Всё ведёт к документу: последний вопрос и заполненное оглавление открывают его, а не закрывают экран. */
  endsWithCase?: boolean;
}

export function FcFrame({ chapters, questions, doc, onChange, onGuide, caseTitle, caseLabel, renderCase, endsWithCase = false }: Props) {
  const close = useContext(SheetBackContext);
  const [currentId, setCurrentId] = useState(() => resumeId(questions, doc));
  const [view, setView] = useState<'toc' | 'question' | 'case'>('toc');
  const help = useFcHelp();
  // Пришли из документа целиком — над вопросом ссылка назад, на то же место.
  const [fromCase, setFromCase] = useState(false);
  const caseScroll = useRef(0);
  const caseState = useFcCaseState();
  const top = useRef<HTMLDivElement>(null);
  const scroller = () => top.current?.closest('.cfs-body');
  useLayoutEffect(() => { if (view === 'case') top.current?.closest('.cfs-body')?.scrollTo?.(0, caseScroll.current); }, [view]);
  const index = Math.max(0, questions.findIndex((q) => q.id === currentId));
  const question = questions[index];
  const chapter = chapters.find((c) => c.id === question.chapter) ?? chapters[0];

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
  const next = () => (index + 1 < questions.length ? go(questions[index + 1].id) : endsWithCase ? showCase() : close?.());
  if (view === 'case') {
    return (
      <div className="fc fc--case" ref={top}>
        {renderCase({
          ...caseState,
          onGo: (id) => { caseScroll.current = scroller()?.scrollTop ?? 0; setFromCase(true); go(id); },
          onToc: () => { setView('toc'); scroller()?.scrollTo?.(0, 0); },
          onStart: () => go(questions[0].id),
        })}
      </div>
    );
  }
  const ownHelp = typeof question.help === 'object';
  if (help.example && typeof question.help === 'string') return <FcExampleView from={help.example} current={question.help} onBack={() => help.setExample(null)} />;
  return (
    <div className="fc" data-view={view} ref={top}>
      <FcAside chapters={chapters} caseLabel={caseLabel} questions={questions} doc={doc} currentChapter={chapter.id} onCase={() => showCase()}
        onExample={ownHelp ? undefined : () => help.setExample('toc')} endsWithCase={endsWithCase} onResume={() => go(question.id)}
        onOpen={(id) => { setFromCase(false); go(chapterStart(questions, id, doc)); }} />
      <div className="fc-main">
        {fromCase && <button type="button" className="ds-back fc-from-case" onClick={() => showCase(caseScroll.current)}><GlyphArrowLeft /> {caseTitle}</button>}
        <FcQuestionView key={question.id} chapter={chapter} question={question} questions={questions} doc={doc}
          onChange={onChange} onToc={() => setView('toc')} onGo={go} onGuide={onGuide} help={help} />
        <div className="fc-nav">
          {index > 0 && <button type="button" className="ds-btn ds-btn--secondary" onClick={() => go(questions[index - 1].id)}>Предыдущий</button>}
          <button type="button" className="ds-btn fc-next" onClick={next}>{index + 1 < questions.length ? 'Дальше' : endsWithCase ? 'Посмотреть целиком' : 'Готово'}</button>
        </div>
      </div>
    </div>
  );
}
