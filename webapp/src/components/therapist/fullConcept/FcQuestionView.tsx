// Один вопрос крупно: сегменты подраздела, заголовок со знаком главы и блоки ответов.
import { SignArt } from '../../art/SignArt';
import { FcColumns, FcPairs, FcScale } from './FcChoices';
import { FcPick } from './FcPick';
import { FcProblems } from './FcProblems';
import { FcTexts } from './FcTexts';
import { questionFilled, siblings } from './fcModel';
import type { FcChapter } from './fcChapters';
import type { Doc, FcBlock, FcQuestion } from './fcTypes';

interface Props {
  chapter: FcChapter;
  question: FcQuestion;
  questions: FcQuestion[];
  doc: Doc;
  onChange: (next: Doc) => void;
  onNext: () => void;
  onToc: () => void;
}

function Block({ block, doc, onChange, onNext }: { block: FcBlock; doc: Doc; onChange: (next: Doc) => void; onNext: () => void }) {
  switch (block.kind) {
    case 'texts': return <FcTexts fields={block.fields} folded={block.folded} doc={doc} onChange={onChange} />;
    case 'scale': return <FcScale block={block} doc={doc} onChange={onChange} onAdvance={onNext} />;
    case 'columns': return <FcColumns block={block} doc={doc} onChange={onChange} />;
    case 'pairs': return <FcPairs block={block} doc={doc} onChange={onChange} />;
    case 'pick': return <FcPick block={block} doc={doc} onChange={onChange} />;
    case 'problems': return <FcProblems suggest={block.suggest} doc={doc} onChange={onChange} />;
  }
}

export function FcQuestionView({ chapter, question, questions, doc, onChange, onNext, onToc }: Props) {
  const group = siblings(questions, question);
  const at = group.indexOf(question);
  const eyebrow = [chapter.title, question.group].filter(Boolean).join(' · ');
  return (
    <>
      <button type="button" className="fc-eyebrow" onClick={onToc}>
        <span aria-hidden="true">‹ </span>{eyebrow}{group.length > 1 ? ` · ${at + 1} из ${group.length}` : ''}
      </button>
      {group.length > 1 && (
        <div className="fc-segments" aria-hidden="true">
          {group.map((q) => <span key={q.id} className={q === question ? 'is-now' : questionFilled(q, doc) ? 'is-done' : ''} />)}
        </div>
      )}
      <div className="fc-head">
        <span className="pp-row-art fc-sign"><SignArt sign={chapter.sign} size="row" /></span>
        <h3 className="ds-h2 fc-title">{question.title}</h3>
      </div>
      {question.hint && <p className="fc-hint">{question.hint}</p>}
      {question.blocks.map((block, i) => <Block key={`${question.id}-${i}`} block={block} doc={doc} onChange={onChange} onNext={onNext} />)}
    </>
  );
}
