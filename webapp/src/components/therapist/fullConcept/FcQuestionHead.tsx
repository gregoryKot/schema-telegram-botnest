// Шапка вопроса: где он в главе, зачем глава (на первом вопросе), сегменты и заголовок.
import { SignArt } from '../../art/SignArt';
import { questionFilled, siblings } from './fcModel';
import type { FcChapter } from './fcChapters';
import type { Doc, FcQuestion } from './fcTypes';

interface Props {
  chapter: FcChapter;
  question: FcQuestion;
  questions: FcQuestion[];
  doc: Doc;
  title: string;
  /** Зачем глава: один раз, на её первом вопросе; дальше то же под «Зачем и пример». */
  about?: string;
  onToc: () => void;
}

export function FcQuestionHead({ chapter, question, questions, doc, title, about, onToc }: Props) {
  const group = siblings(questions, question);
  const eyebrow = [chapter.title, question.group].filter(Boolean).join(' · ');
  return (
    <>
      <button type="button" className="fc-eyebrow" onClick={onToc}>
        <span aria-hidden="true">‹ </span>{eyebrow}{group.length > 1 ? ` · ${group.indexOf(question) + 1} из ${group.length}` : ''}
      </button>
      {about && <p className="fc-chapter-about">{about}</p>}
      {group.length > 1 && (
        <div className="fc-segments" aria-hidden="true">
          {group.map((q) => <span key={q.id} className={q === question ? 'is-now' : questionFilled(q, doc) ? 'is-done' : ''} />)}
        </div>
      )}
      <div className="fc-head">
        <span className="pp-row-art fc-sign"><SignArt sign={chapter.sign} size="row" /></span>
        <h3 className="ds-h2 fc-title">{title}</h3>
      </div>
    </>
  );
}
