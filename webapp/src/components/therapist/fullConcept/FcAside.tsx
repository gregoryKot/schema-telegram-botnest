// Колонка слева (на телефоне — первый экран): главы, весь случай, пример, «Продолжить».
import type { FcChapter } from './fcChapters';
import { questionFilled } from './fcModel';
import { FcToc } from './FcToc';
import type { Doc, AnyQuestion } from './fcTypes';

interface Props {
  chapters: FcChapter[];
  questions: AnyQuestion[];
  doc: Doc;
  currentChapter: string;
  onOpen: (chapter: string) => void;
  onCase: () => void;
  /** Подпись ссылки на документ целиком. */
  caseLabel: string;
  /** Нет вымышленного случая целиком — нет и ссылки. */
  onExample?: () => void;
  onResume: () => void;
  endsWithCase?: boolean;
}

export function FcAside({ chapters, caseLabel, questions, doc, currentChapter, onOpen, onCase, onExample, onResume, endsWithCase }: Props) {
  const answered = questions.filter((q) => questionFilled(q, doc)).length;
  const complete = !!endsWithCase && answered === questions.length;
  return (
    <div className="fc-aside">
      <FcToc chapters={chapters} questions={questions} doc={doc} currentChapter={currentChapter} onOpen={onOpen} />
      <div className="fc-aside-links">
        <button type="button" className={`ds-link fc-to-case${complete ? ' fc-to-case--twice' : ''}`} onClick={onCase}>{caseLabel} →</button>
        {onExample && <button type="button" className="ds-link fc-to-case" onClick={onExample}>Пример заполнения →</button>}
      </div>
      <div className="fc-resume">
        <button type="button" className="ds-btn ds-btn--lg" onClick={complete ? onCase : onResume}>{complete ? caseLabel : endsWithCase && answered === 0 ? 'Начать' : 'Продолжить'}</button>
      </div>
    </div>
  );
}
