// Шапка вопроса: где он в главе, сегменты и заголовок.
import { SignArt } from '../../art/SignArt';
import { questionFilled, siblings } from './fcModel';
import type { FcChapter } from './fcChapters';
import type { Doc, AnyQuestion } from './fcTypes';

interface Props {
  chapter: FcChapter;
  question: AnyQuestion;
  questions: AnyQuestion[];
  doc: Doc;
  title: string;
  onToc: () => void;
}

export function FcQuestionHead({ chapter, question, questions, doc, title, onToc }: Props) {
  const group = siblings(questions, question);
  const eyebrow = [chapter.title, question.group].filter(Boolean).join(' · ');
  return (
    <>
      <div className="fc-eyebrow">
        <span>{eyebrow}{group.length > 1 ? ` · ${group.indexOf(question) + 1} из ${group.length}` : ''}</span>
        <button type="button" className="ds-link fc-to-toc" onClick={onToc}>Все главы</button>
      </div>
      {group.length > 1 && (
        <div className="fc-segments" aria-hidden="true">
          {group.map((q) => <span key={q.id} className={q === question ? 'is-now' : questionFilled(q, doc) ? 'is-done' : ''} />)}
        </div>
      )}
      <div className="fc-head">
        <span className="sign-plate sign-plate--sunk fc-sign"><SignArt sign={chapter.sign} size="row" /></span>
        <h3 className="fc-title">{title}</h3>
      </div>
    </>
  );
}
