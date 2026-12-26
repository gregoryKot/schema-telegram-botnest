// Содержимое экрана: оглавление и один вопрос; на телефоне — по очереди.
import { useContext, useMemo, useRef, useState } from 'react';
import { useGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import { useTr } from '../../../utils/addressForm';
import { SheetBackContext } from '../sheetBackContext';
import type { ClientDetail } from '../clientSheetTypes';
import { buildQuestions, FC_SCREEN_CHAPTERS } from './fcChapters';
import { chapterStart, resumeId } from './fcModel';
import { fcSources } from './fcSources';
import { FcQuestionView } from './FcQuestionView';
import { FcToc } from './FcToc';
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
  const questions = buildQuestions(fcSources(detail), doc, concerns, cards);
  const [currentId, setCurrentId] = useState(() => resumeId(questions, doc));
  const [view, setView] = useState<'toc' | 'question'>('toc');
  const top = useRef<HTMLDivElement>(null);
  const index = Math.max(0, questions.findIndex((q) => q.id === currentId));
  const question = questions[index];
  const chapter = FC_SCREEN_CHAPTERS.find((c) => c.id === question.chapter) ?? FC_SCREEN_CHAPTERS[0];

  function go(id: string) {
    setCurrentId(id);
    setView('question');
    top.current?.closest('.cfs-body')?.scrollTo?.(0, 0);
  }
  // Функцией от прошлого: шкала с переходом зовёт это из обработчика вместе с записью.
  const next = () => (index + 1 < questions.length ? go(questions[index + 1].id) : close?.());

  return (
    <div className="fc" data-view={view} style={{ '--h': chapter.hue } as React.CSSProperties} ref={top}>
      <div className="fc-aside">
        <FcToc chapters={FC_SCREEN_CHAPTERS} questions={questions} doc={doc} currentChapter={chapter.id}
          onOpen={(id) => go(chapterStart(questions, id, doc))} />
        <button type="button" className="ds-btn ds-btn--primary fc-resume" onClick={() => go(question.id)}>Продолжить</button>
      </div>
      <div className="fc-main">
        <FcQuestionView key={question.id} chapter={chapter} question={question} questions={questions} doc={doc}
          onChange={onChange} onNext={next} onToc={() => setView('toc')} onGo={go} onGuide={onGuide} />
        <div className="fc-nav">
          <button type="button" className="ds-btn ds-btn--secondary" disabled={index === 0} onClick={() => go(questions[index - 1].id)}>← Назад</button>
          <button type="button" className="ds-btn ds-btn--primary" onClick={next}>{index + 1 < questions.length ? 'Дальше' : 'Готово'}</button>
        </div>
      </div>
    </div>
  );
}
