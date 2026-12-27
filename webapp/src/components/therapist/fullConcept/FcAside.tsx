// Колонка слева (на телефоне — первый экран): главы, весь случай, пример, «Продолжить».
import { FC_SCREEN_CHAPTERS } from './fcChapters';
import { FcToc } from './FcToc';
import type { Doc, FcQuestion } from './fcTypes';

interface Props {
  questions: FcQuestion[];
  doc: Doc;
  currentChapter: string;
  onOpen: (chapter: string) => void;
  onCase: () => void;
  onExample: () => void;
  onResume: () => void;
}

export function FcAside({ questions, doc, currentChapter, onOpen, onCase, onExample, onResume }: Props) {
  return (
    <div className="fc-aside">
      <FcToc chapters={FC_SCREEN_CHAPTERS} questions={questions} doc={doc} currentChapter={currentChapter} onOpen={onOpen} />
      <div className="fc-aside-links">
        <button type="button" className="ds-link fc-to-case" onClick={onCase}>Весь случай целиком →</button>
        <button type="button" className="ds-link fc-to-case" onClick={onExample}>Пример заполнения →</button>
      </div>
      <div className="fc-resume">
        <button type="button" className="ds-btn ds-btn--primary" onClick={onResume}>Продолжить</button>
      </div>
    </div>
  );
}
