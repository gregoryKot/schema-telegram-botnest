// Один вопрос крупно: сегменты подраздела, заголовок со знаком главы и блоки ответов.
// Открытое поле держит вопрос: от него зависит заголовок (копинг).
import { useState } from 'react';
import { FcColumns, FcPairs } from './FcChoices';
import { FcLevels } from './FcLevels';
import { FcPick } from './FcPick';
import { FcProblems } from './FcProblems';
import { FcGoalList } from './FcGoalList';
import { FcHelpPanel } from './FcHelpPanel';
import { FcRemove } from './FcRemove';
import { FcQuestionHead } from './FcQuestionHead';
import { FcScale } from './FcScale';
import { FcSteps } from './FcSteps';
import { FcTexts } from './FcTexts';
import { initialOpen } from './fcModel';
import type { FcChapter } from './fcChapters';
import type { FcHelpState } from './useFcHelp';
import type { Doc, FcAbout, FcBlock, FcQuestion } from './fcTypes';

interface Props {
  chapter: FcChapter;
  question: FcQuestion;
  questions: FcQuestion[];
  doc: Doc;
  onChange: (next: Doc) => void;
  onToc: () => void;
  onGo: (id: string) => void;
  onGuide: (about: FcAbout) => void;
  help: FcHelpState;
}

interface BlockProps {
  block: FcBlock;
  doc: Doc;
  onChange: (next: Doc) => void;
  openId: string | null;
  onOpen: (id: string) => void;
  onGo: (id: string) => void;
}

function Block({ block, doc, onChange, openId, onOpen, onGo }: BlockProps) {
  switch (block.kind) {
    case 'texts': return <FcTexts fields={block.fields} folded={block.folded} openId={openId} onOpen={onOpen} doc={doc} onChange={onChange} />;
    case 'scale': return <FcScale block={block} doc={doc} onChange={onChange} />;
    case 'levels': return <FcLevels block={block} doc={doc} onChange={onChange} />;
    case 'columns': return <FcColumns block={block} doc={doc} onChange={onChange} />;
    case 'pairs': return <FcPairs block={block} doc={doc} onChange={onChange} />;
    case 'pick': return <FcPick block={block} doc={doc} onChange={onChange} />;
    case 'steps': return <FcSteps steps={block.steps} doc={doc} onChange={onChange} onGo={onGo} />;
    case 'goals': return <FcGoalList block={block} doc={doc} onChange={onChange} onGo={onGo} />;
    case 'problems': return <FcProblems suggest={block.suggest} doc={doc} onChange={onChange} />;
  }
}

export function FcQuestionView({ chapter, question, questions, doc, onChange, onToc, onGo, onGuide, help }: Props) {
  const texts = question.blocks.find((b) => b.kind === 'texts');
  const [openId, setOpenId] = useState(() => (texts ? initialOpen(texts.fields, texts.folded, doc) : null));
  const { about } = question;
  const first = questions.find((q) => q.chapter === chapter.id) === question;
  return (
    <>
      <FcQuestionHead chapter={chapter} question={question} questions={questions} doc={doc} onToc={onToc}
        title={texts?.fields.find((f) => f.id === openId)?.title ?? question.title} about={first ? chapter.about : undefined} />
      <FcHelpPanel help={question.help} title={question.title} about={first ? undefined : chapter.about} state={help} />
      {question.tabs && (
        <div className="fc-chips fc-tabs" role="group" aria-label={question.group}>
          {question.tabs.map((t) => (
            <button key={t.to} type="button" className={t.add ? 'ds-link fc-take' : `ds-chip ds-chip--toggle fc-chip${t.current ? ' is-on' : ''}`}
              aria-current={t.current || undefined} onClick={() => { if (t.create) onChange(t.create(doc)); onGo(t.to); }}>{t.label}</button>
          ))}
        </div>
      )}
      {question.blocks.map((block, i) => (
        <Block key={`${question.id}-${i}`} block={block} doc={doc} onChange={onChange} openId={openId} onOpen={setOpenId} onGo={onGo} />
      ))}
      {question.remove && <FcRemove remove={question.remove} doc={doc} onChange={onChange} onGo={onGo} />}
      {about && (
        <button type="button" className="ds-link fc-guide" onClick={() => onGuide(about)}>В справочнике →</button>
      )}
    </>
  );
}
